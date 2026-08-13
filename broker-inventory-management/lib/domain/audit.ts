import { getDB, nextId } from "./store"

export function addAudit(params: {
  userId: string
  userName: string
  action: string
  entity: string
  entityId: string
  previousValue?: unknown
  newValue?: unknown
}): void {
  const db = getDB()
  db.auditLogs.push({
    id: nextId("audit", db.auditLogs),
    userId: params.userId,
    userName: params.userName,
    action: params.action,
    entity: params.entity,
    entityId: params.entityId,
    previousValue:
      params.previousValue === undefined
        ? null
        : JSON.stringify(params.previousValue),
    newValue:
      params.newValue === undefined ? null : JSON.stringify(params.newValue),
    createdAt: new Date().toISOString(),
  })
}
