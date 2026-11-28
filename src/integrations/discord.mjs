import { Client, Events, GatewayIntentBits, REST, Routes } from 'discord.js';

export function create_discord_client(dispatch) {
  const client = new Client({ intents: [GatewayIntentBits.Guilds] });

  client.once(Events.ClientReady, () => console.info('Discord bot connected.'));
  client.on(Events.InteractionCreate, dispatch);
  client.on(Events.Error, () =>
    console.error('The Discord client reported an error.'),
  );
  client.on(Events.ShardError, () =>
    console.error('The Discord gateway connection encountered an error.'),
  );
  return client;
}

export async function publish_commands(token, target, commands) {
  const rest = new REST({ version: '10' }).setToken(token);
  const { application_id, guild_id } = target;
  const route = guild_id
    ? Routes.applicationGuildCommands(application_id, guild_id)
    : Routes.applicationCommands(application_id);
  const body = commands.map((command) => command.data);

  await rest.put(route, { body });
}
