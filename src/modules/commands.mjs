import {
  ApplicationCommandOptionType,
  InteractionContextType,
  MessageFlags,
} from 'discord.js';
import { readFile as read_file } from 'node:fs/promises';

async function execute_avatar(interaction) {
  const user = interaction.options.getUser('user') ?? interaction.user;

  await interaction.reply({
    embeds: [
      {
        title: `Avatar of ${user.username}`,
        image: { url: user.displayAvatarURL({ size: 1024 }) },
      },
    ],
  });
}

function create_avatar_command() {
  return {
    data: {
      name: 'avatar',
      description: 'Displays the avatar of a Discord user.',
      options: [
        {
          type: ApplicationCommandOptionType.User,
          name: 'user',
          description: 'The user whose avatar to display. Defaults to you.',
          required: false,
        },
      ],
    },
    execute: execute_avatar,
  };
}

async function execute_ping(interaction) {
  await interaction.reply({ content: 'Pong!' });
}

async function read_rules_embed() {
  const rules = await read_file(
    new URL('../../assets/server-rules.md', import.meta.url),
    'utf8',
  );
  const title_end = rules.indexOf('\n');

  return {
    title: rules.slice(2, title_end).trimEnd(),
    description: rules.slice(title_end + 1).trim(),
  };
}

async function execute_rules(interaction) {
  const { guild } = interaction;

  if (!guild) {
    await interaction.reply({
      content: 'This command can only be used in a server.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.reply({ embeds: [await read_rules_embed()] });
}

async function execute_server_info(interaction) {
  const { guild } = interaction;

  if (!guild) {
    await interaction.reply({
      content: 'This command can only be used in a server.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.reply({
    embeds: [
      {
        title: 'Server information',
        fields: [
          { name: 'Server name', value: guild.name },
          { name: 'Server ID', value: guild.id },
          { name: 'Member count', value: String(guild.memberCount) },
          { name: 'Owner', value: `<@${guild.ownerId}>` },
          {
            name: 'Created',
            value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:F>`,
          },
        ],
      },
    ],
  });
}

function format_command(command) {
  const { name, description } = command.data;

  return `\`/${name}\` — ${description}`;
}

export function create_commands() {
  async function execute_help(interaction) {
    const lines = commands.map(format_command);

    await interaction.reply({ content: lines.join('\n') });
  }

  const commands = [
    create_avatar_command(),
    {
      data: {
        name: 'ping',
        description: 'Checks whether the bot is responding.',
      },
      execute: execute_ping,
    },
    {
      data: { name: 'help', description: 'Lists the available commands.' },
      execute: execute_help,
    },
    {
      data: {
        name: 'rules',
        description: 'Displays the server rules.',
        contexts: [InteractionContextType.Guild],
      },
      execute: execute_rules,
    },
    {
      data: {
        name: 'serverinfo',
        description: 'Displays information about this server.',
        contexts: [InteractionContextType.Guild],
      },
      execute: execute_server_info,
    },
  ];

  return commands;
}
