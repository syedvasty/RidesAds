import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { NotificationService } from "../notifications/notification.service";
import { PrismaService } from "../prisma.service";
import {
  AddAttachmentDto,
  AddMessageDto,
  AdminTicketUpdateDto,
  CreateTicketDto,
} from "./support.dto";
import { StorageService } from "../storage/storage.service";
import { QueueService } from "../queue/queue.service";

@Injectable()
export class SupportService {
  constructor(
    private readonly db: PrismaService,
    private readonly notifications: NotificationService,
    private readonly storage: StorageService,
    private readonly queue: QueueService,
  ) {}
  async create(userId: string, dto: CreateTicketDto) {
    const ticket = await this.db.supportTicket.create({
      data: {
        requesterUserId: userId,
        category: dto.category,
        priority: "NORMAL",
        status: "OPEN",
        subject: dto.subject,
        messages: { create: { authorUserId: userId, body: dto.message } },
      },
      include: { messages: true },
    });
    await this.db.auditLog.create({
      data: {
        actorUserId: userId,
        action: "SUPPORT_TICKET_CREATED",
        resourceType: "SupportTicket",
        resourceId: ticket.id,
      },
    });
    return ticket;
  }
  mine(userId: string) {
    return this.db.supportTicket.findMany({
      where: { requesterUserId: userId },
      include: {
        messages: { where: { internal: false }, orderBy: { createdAt: "asc" } },
        attachments: true,
      },
      orderBy: { updatedAt: "desc" },
    });
  }
  async reply(userId: string, id: string, dto: AddMessageDto) {
    const ticket = await this.db.supportTicket.findFirst({
      where: { id, requesterUserId: userId },
    });
    if (!ticket) throw new NotFoundException("Support ticket not found");
    if (["RESOLVED", "CLOSED"].includes(ticket.status))
      throw new ForbiddenException("Resolved ticket cannot be updated");
    return this.db.supportMessage.create({
      data: { ticketId: id, authorUserId: userId, body: dto.body },
    });
  }
  adminQueue() {
    return this.db.supportTicket.findMany({
      where: { status: { not: "CLOSED" } },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
        attachments: true,
      },
      orderBy: [{ priority: "desc" }, { updatedAt: "asc" }],
    });
  }
  async update(id: string, actorUserId: string, dto: AdminTicketUpdateDto) {
    const ticket = await this.db.supportTicket.findUnique({ where: { id } });
    if (!ticket) throw new NotFoundException("Support ticket not found");
    const updated = await this.db.supportTicket.update({
      where: { id },
      data: {
        ...dto,
        resolvedAt:
          dto.status === "RESOLVED"
            ? new Date()
            : dto.status && dto.status !== "RESOLVED"
              ? null
              : undefined,
      },
    });
    await this.db.auditLog.create({
      data: {
        actorUserId,
        action: "SUPPORT_TICKET_UPDATED",
        resourceType: "SupportTicket",
        resourceId: id,
        metadata: {
          priority: dto.priority ?? null,
          status: dto.status ?? null,
          assignedToUserId: dto.assignedToUserId ?? null,
        },
      },
    });
    if (dto.status)
      await this.notifications.notify(
        ticket.requesterUserId,
        "SUPPORT_TICKET_UPDATED",
        { ticketId: id, status: dto.status },
      );
    return updated;
  }
  async adminReply(
    id: string,
    actorUserId: string,
    dto: AddMessageDto,
    internal = false,
  ) {
    const ticket = await this.db.supportTicket.findUnique({ where: { id } });
    if (!ticket) throw new NotFoundException("Support ticket not found");
    const message = await this.db.supportMessage.create({
      data: {
        ticketId: id,
        authorUserId: actorUserId,
        body: dto.body,
        internal,
      },
    });
    if (!internal)
      await this.notifications.notify(ticket.requesterUserId, "SUPPORT_REPLY", {
        ticketId: id,
      });
    return message;
  }
  async attachment(
    userId: string,
    ticketId: string,
    dto: AddAttachmentDto,
    isAdmin = false,
  ) {
    const ticket = await this.db.supportTicket.findUnique({
      where: { id: ticketId },
    });
    if (!ticket || (!isAdmin && ticket.requesterUserId !== userId))
      throw new NotFoundException("Support ticket not found");
    if (dto.messageId && !await this.db.supportMessage.findFirst({ where: { id: dto.messageId, ticketId } }))
      throw new NotFoundException("Support message not found in this ticket");
    const storageKey = `support/${ticketId}/${randomUUID()}-${dto.fileName.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const attachment = await this.db.supportAttachment.create({
      data: {
        ticketId,
        messageId: dto.messageId,
        storageKey,
        fileName: dto.fileName,
        mimeType: dto.mimeType,
        sizeBytes: dto.sizeBytes,
      },
    });
    return {
      attachment,
      upload: await this.storage.signedUpload(
        storageKey,
        dto.mimeType,
        dto.sizeBytes,
      ),
    };
  }
  async completeAttachment(userId:string,ticketId:string,attachmentId:string,isAdmin=false){const attachment=await this.db.supportAttachment.findFirst({where:{id:attachmentId,ticketId,...(!isAdmin?{ticket:{requesterUserId:userId}}:{})}});if(!attachment)throw new NotFoundException("Support attachment not found");const object=await this.storage.inspect(attachment.storageKey);if(object.sizeBytes!==attachment.sizeBytes||object.contentType!==attachment.mimeType)throw new ForbiddenException("Uploaded attachment metadata does not match");const updated=await this.db.supportAttachment.update({where:{id:attachmentId},data:{scanStatus:"QUEUED_FOR_SCAN"}});await this.queue.enqueue("MEDIA_INSPECTION",{subjectType:"SUPPORT_ATTACHMENT",subjectId:attachmentId},`media:support-attachment:${attachmentId}`);await this.db.auditLog.create({data:{actorUserId:userId,action:'SUPPORT_ATTACHMENT_UPLOADED',resourceType:'SupportAttachment',resourceId:attachmentId}});return updated;}
}
