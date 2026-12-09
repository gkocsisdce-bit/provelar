import { prisma } from './prisma';

export async function logAudit({
  action,
  entityType,
  entityId,
  userId,
  details,
  ipAddress,
}: {
  action: string;
  entityType: string;
  entityId?: string;
  userId?: string;
  details?: string;
  ipAddress?: string;
}) {
  try {
    await prisma.auditLog.create({
      data: { action, entityType, entityId, userId, details, ipAddress },
    });
  } catch (error) {
    console.error('Failed to log audit:', error);
  }
}
