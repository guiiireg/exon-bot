export function read_token(environment = process.env) {
  const token = environment.DISCORD_TOKEN?.trim();

  if (!token) throw new Error('DISCORD_TOKEN is required.');

  return token;
}

export function read_command_target(environment = process.env) {
  const application_id = environment.DISCORD_APPLICATION_ID?.trim();
  const guild_id = environment.DISCORD_GUILD_ID?.trim();
  const discord_id = /^\d{17,20}$/;

  if (!discord_id.test(application_id ?? ''))
    throw new Error('DISCORD_APPLICATION_ID must be a valid Discord ID.');
  if (guild_id && !discord_id.test(guild_id))
    throw new Error('DISCORD_GUILD_ID must be a valid Discord ID.');

  return { application_id, guild_id };
}
