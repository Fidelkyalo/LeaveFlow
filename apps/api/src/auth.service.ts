import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { LeaveFlowStoreService } from './store.service';

export interface AuthToken {
  token: string;
  employeeId: string;
  organizationId: string;
  role: string;
  firstName: string;
  lastName: string;
  email: string;
}

@Injectable()
export class AuthService {
  constructor(private readonly store: LeaveFlowStoreService) {}

  private get jwtSecret(): string {
    return process.env.JWT_SECRET || 'leaveflow-dev-secret-change-in-production';
  }

  /**
   * Hash a plain-text password. Used when admin sets/resets a password.
   */
  async hashPassword(plain: string): Promise<string> {
    return bcrypt.hash(plain, 12);
  }

  /**
   * Login: verify email + password, return a signed JWT.
   */
  async login(email: string, password: string): Promise<AuthToken> {
    if (!email?.trim() || !password) {
      throw new BadRequestException('Email and password are required.');
    }

    const { employee, org } = this.store.findEmployeeByEmail(email.trim().toLowerCase());
    if (!employee || !org) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const passwordHash = this.store.getPasswordHash(employee.id);
    if (!passwordHash) {
      throw new UnauthorizedException('Account not activated. Contact your HR administrator to set your password.');
    }

    const valid = await bcrypt.compare(password, passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const payload = {
      sub: employee.id,
      organization_id: org.id,
      employee_id: employee.id,
      user_role: employee.role,
      email: employee.email,
    };

    const token = jwt.sign(payload, this.jwtSecret, { expiresIn: '8h' });

    return {
      token,
      employeeId: employee.id,
      organizationId: org.id,
      role: employee.role,
      firstName: employee.firstName,
      lastName: employee.lastName,
      email: employee.email,
    };
  }

  /**
   * Verify a JWT and return its claims. Throws if invalid or expired.
   */
  verifyToken(token: string): { employee_id: string; organization_id: string; user_role: string; email: string } {
    try {
      return jwt.verify(token, this.jwtSecret) as {
        employee_id: string;
        organization_id: string;
        user_role: string;
        email: string;
      };
    } catch {
      throw new UnauthorizedException('Invalid or expired session. Please log in again.');
    }
  }

  /**
   * Admin sets or resets an employee's password. Only HR_ADMIN, HR_MANAGER, or ORGANIZATION_OWNER can do this.
   */
  async setPassword(actorEmployeeId: string, actorOrgId: string, targetEmployeeId: string, newPassword: string): Promise<{ success: boolean }> {
    const { employee: actor } = this.store.findEmployeeById(actorOrgId, actorEmployeeId);
    if (!actor) throw new UnauthorizedException('Actor not found.');

    const allowedRoles = ['ORGANIZATION_OWNER', 'HR_ADMIN', 'HR_MANAGER'];
    if (!allowedRoles.includes(actor.role)) {
      throw new UnauthorizedException('Only HR Managers, HR Administrators, or Organization Owners can set employee passwords.');
    }

    if (!newPassword || newPassword.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters.');
    }

    const { employee: target } = this.store.findEmployeeById(actorOrgId, targetEmployeeId);
    if (!target) throw new BadRequestException('Target employee not found.');

    const hash = await this.hashPassword(newPassword);
    this.store.setPasswordHash(targetEmployeeId, hash);

    return { success: true };
  }
}
