import { read_token } from '../config/environment.mjs';
import { create_discord_client } from '../integrations/discord.mjs';
import { create_commands } from '../modules/commands.mjs';
import { create_dispatcher } from './dispatch.mjs';

export async function start_bot() {
  let token;
  let client;

  try {
    token = read_token();
  } catch (configuration_error) {
    console.error(configuration_error.message);
    process.exitCode = 1;
    return;
  }

  try {
    client = create_discord_client(create_dispatcher(create_commands()));
    await client.login(token);
  } catch {
    console.error('Could not connect to Discord. Check the bot configuration.');
    process.exitCode = 1;
    await client?.destroy();
  }
}
