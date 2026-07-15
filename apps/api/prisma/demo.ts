import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { DemoModule } from '../src/demo/demo.module';
import { DemoService } from '../src/demo/demo.service';

@Module({imports:[AppModule,DemoModule]})
class DemoCliModule{}
async function main(){if(process.env.NODE_ENV==='production')throw new Error('Demo simulation is disabled in production');const app=await NestFactory.createApplicationContext(DemoCliModule,{logger:false});try{const result=await app.get(DemoService).simulate();process.stdout.write(`${JSON.stringify(result,null,2)}\n`)}finally{await app.close()}}
void main().catch(error=>{process.stderr.write(`${error instanceof Error?error.message:'Demo simulation failed'}\n`);process.exitCode=1});
