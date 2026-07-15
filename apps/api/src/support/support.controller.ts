import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import type { AuthenticatedUser } from "../auth/auth.types";
import { CurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";
import {
  AddAttachmentDto,
  AddMessageDto,
  AdminTicketUpdateDto,
  CreateTicketDto,
} from "./support.dto";
import { SupportService } from "./support.service";
@ApiTags("support")
@ApiBearerAuth()
@Controller("support")
@UseGuards(JwtAuthGuard, RolesGuard)
export class SupportController {
  constructor(private readonly support: SupportService) {}
  @Post("tickets") create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateTicketDto,
  ) {
    return this.support.create(user.id, dto);
  }
  @Get("tickets") mine(@CurrentUser() user: AuthenticatedUser) {
    return this.support.mine(user.id);
  }
  @Post("tickets/:id/messages") reply(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body() dto: AddMessageDto,
  ) {
    return this.support.reply(user.id, id, dto);
  }
  @Post("tickets/:id/attachments") attachment(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body() dto: AddAttachmentDto,
  ) {
    return this.support.attachment(user.id, id, dto);
  }
  @Post("tickets/:ticketId/attachments/:attachmentId/upload-complete") completeAttachment(@CurrentUser() user:AuthenticatedUser,@Param("ticketId") ticketId:string,@Param("attachmentId") attachmentId:string){return this.support.completeAttachment(user.id,ticketId,attachmentId);}
  @Get("admin/tickets")
  @Roles("ADMIN", "SUPER_ADMIN", "SUPPORT_AGENT")
  queue() {
    return this.support.adminQueue();
  }
  @Patch("admin/tickets/:id")
  @Roles("ADMIN", "SUPER_ADMIN", "SUPPORT_AGENT")
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body() dto: AdminTicketUpdateDto,
  ) {
    return this.support.update(id, user.id, dto);
  }
  @Post("admin/tickets/:id/replies")
  @Roles("ADMIN", "SUPER_ADMIN", "SUPPORT_AGENT")
  adminReply(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body() dto: AddMessageDto,
  ) {
    return this.support.adminReply(id, user.id, dto, false);
  }
  @Post("admin/tickets/:id/notes")
  @Roles("ADMIN", "SUPER_ADMIN", "SUPPORT_AGENT")
  note(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body() dto: AddMessageDto,
  ) {
    return this.support.adminReply(id, user.id, dto, true);
  }
  @Post("admin/tickets/:id/attachments")
  @Roles("ADMIN", "SUPER_ADMIN", "SUPPORT_AGENT")
  adminAttachment(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string, @Body() dto: AddAttachmentDto) {
    return this.support.attachment(user.id, id, dto, true);
  }
  @Post("admin/tickets/:ticketId/attachments/:attachmentId/upload-complete")
  @Roles("ADMIN", "SUPER_ADMIN", "SUPPORT_AGENT")
  completeAdminAttachment(@CurrentUser() user: AuthenticatedUser, @Param("ticketId") ticketId: string, @Param("attachmentId") attachmentId: string) {
    return this.support.completeAttachment(user.id, ticketId, attachmentId, true);
  }
}
