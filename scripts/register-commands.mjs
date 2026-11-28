import { read_command_target, read_token } from '../src/config/environment.mjs';
import { publish_commands } from '../src/integrations/discord.mjs';
import { create_commands } from '../src/modules/commands.mjs';

export async function register_commands() {
  let token;
  let target;

  try {
    token = read_token();
    target = read_command_target();
  } catch (configuration_error) {
    console.error(configuration_error.message);
    process.exitCode = 1;
    return;
  }

  try {
    await publish_commands(token, target, create_commands());
    console.info(
      target.guild_id
        ? 'Server commands registered.'
        : 'Global commands registered.',
    );
  } catch {
    console.error('Could not register Discord commands.');
    process.exitCode = 1;
  }
}
