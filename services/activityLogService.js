const { ActivityLog } = require("../models");

/**
 * Records an important business action in ActivityLogs.
 * Never store passwords, tokens, or secrets in description.
 */
async function logActivity({
    userId = null,
    action,
    entityType,
    entityId = null,
    description,
    ipAddress = null,
    transaction = null
}) {
    return ActivityLog.create(
        {
            userId,
            action,
            entityType,
            entityId,
            description,
            ipAddress
        },
        transaction ? { transaction } : {}
    );
}

module.exports = {
    logActivity
};
