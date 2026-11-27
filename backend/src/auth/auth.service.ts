import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
@Injectable()
export class AuthService {
 constructor(private db:PrismaService, private jwt:JwtService){}
 async register(data:any){
  const email=String(data.email||'').trim().toLowerCase(); const password=String(data.password||'');
  if(!/^\S+@\S+\.\S+$/.test(email)||password.length<8) throw new ConflictException('Enter a valid email and a password with at least 8 characters.');
  if(await this.db.user.findUnique({where:{email}})) throw new ConflictException('An account with this email already exists.');
  const user=await this.db.user.create({data:{email,passwordHash:await bcrypt.hash(password,12),fullName:String(data.fullName||'').trim()}});
  return this.issue(user);
 }
 async login(data:any){const email=String(data.email||'').trim().toLowerCase();const user=await this.db.user.findUnique({where:{email}});if(!user||!(await bcrypt.compare(String(data.password||''),user.passwordHash)))throw new UnauthorizedException('Email or password is incorrect.');return this.issue(user);}
 private issue(user:any){const accessToken=this.jwt.sign({sub:user.id,email:user.email,role:user.role});return {accessToken,user:{id:user.id,email:user.email,fullName:user.fullName,role:user.role}};}
}
