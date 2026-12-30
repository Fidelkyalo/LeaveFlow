import { Module } from '@nestjs/common';
import { LeaveFlowController } from './leaveflow.controller';
import { LeaveFlowStoreService } from './store.service';
import { LetterGeneratorService } from './letter-generator.service';
import { AiAssistantService } from './ai-assistant.service';
import { PrivateStorageService } from './storage.service';
import { JobQueueService } from './queue.service';
import { AuthService } from './auth.service';

@Module({
  controllers: [LeaveFlowController],
  providers: [
    LetterGeneratorService,
    PrivateStorageService,
    JobQueueService,
    LeaveFlowStoreService,
    AiAssistantService,
    AuthService,
  ],
})
export class AppModule {}
