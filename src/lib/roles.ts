import { PermissionFlagsBits, type Guild, type Snowflake } from 'discord.js';

/**
 * Checks the bot can hand out these roles: it needs Manage Roles and a highest role above them
 * (Discord doesn't let a bot manage roles at or above its own).
 * @returns a problem to show the admin, or null if everything is fine
 */
export function checkAssignableRoles(guild: Guild, roleIds: Iterable<Snowflake | null>) {
	const me = guild.members.me!;
	if (!me.permissions.has(PermissionFlagsBits.ManageRoles)) return 'I need the **Manage Roles** permission.';

	for (const roleId of roleIds) {
		if (!roleId) continue;
		const role = guild.roles.cache.get(roleId);
		if (!role) return `The role <@&${roleId}> doesn't exist anymore.`;
		if (role.managed) return `${role} is managed by an integration and can't be given by bots.`;
		if (role.comparePositionTo(me.roles.highest) >= 0) return `My highest role must be above ${role} in Server Settings → Roles.`;
	}
	return null;
}
