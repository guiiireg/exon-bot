import { MessageFlags } from 'discord.js';

async function reply_with_error(interaction, content) {
  try {
    if (interaction.deferred && !interaction.replied)
      await interaction.editReply({ content });
    else if (interaction.replied)
      await interaction.followUp({ content, flags: MessageFlags.Ephemeral });
    else await interaction.reply({ content, flags: MessageFlags.Ephemeral });
  } catch {
    console.error('Could not respond to this Discord interaction.');
  }
}

export function create_dispatcher(commands) {
  const registry = new Map(
    commands.map((command) => [command.data.name, command]),
  );

  return async function dispatch(interaction) {
    const command = registry.get(interaction.commandName);

    if (!interaction.isChatInputCommand()) return;

    if (!command) {
      await reply_with_error(interaction, 'This command is unavailable.');
      return;
    }

    try {
      await command.execute(interaction);
    } catch {
      console.error('A Discord command failed.');
      await reply_with_error(interaction, 'An error occurred.');
    }
  };
}
