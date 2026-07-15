import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { QueueService } from "./queue/queue.service";
import type { Job } from "bullmq";
import { SessionValidationService } from "./sessions/session-validation.service";
import { FraudService } from "./fraud/fraud.service";
import { MediaInspectionService, type SubjectType } from "./media/media-inspection.service";

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    bufferLogs: true,
  });
  const queue = app.get(QueueService);
  const sessions = app.get(SessionValidationService);
  const fraud = app.get(FraudService);
  const media = app.get(MediaInspectionService);
  await queue.startWorker(async (job: Job) => {
    if (job.name === "MEDIA_INSPECTION")
      return media.inspect(
        String(job.data.subjectType) as SubjectType,
        String(job.data.subjectId),
      );
    const sessionId = String(job.data.sessionId ?? "");
    if (!sessionId) throw new Error("sessionId is required");
    if (job.name === "SESSION_VALIDATION") return sessions.validate(sessionId);
    if (job.name === "FRAUD_SCORING") return fraud.scoreSession(sessionId);
    throw new Error(`Unsupported job type: ${job.name}`);
  });
  const shutdown = async (signal: string) => {
    Logger.log(JSON.stringify({ event: "worker_shutdown", signal }));
    await app.close();
    process.exit(0);
  };
  process.once("SIGTERM", () => void shutdown("SIGTERM"));
  process.once("SIGINT", () => void shutdown("SIGINT"));
}
void bootstrap();
