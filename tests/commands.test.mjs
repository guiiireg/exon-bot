import {
  ApplicationCommandOptionType,
  ComponentType,
  InteractionContextType,
  MessageFlags,
} from 'discord.js';
import assert from 'node:assert/strict';
import { readFile as read_file } from 'node:fs/promises';
import test from 'node:test';
import { read_command_target, read_token } from '../src/config/environment.mjs';
import { create_dispatcher } from '../src/core/dispatch.mjs';
import { create_commands } from '../src/modules/commands.mjs';

function capture_replies() {
  const replies = [];

  async function reply(message) {
    replies.push(message);
  }

  return { replies, interaction: { reply } };
}

async function check_ping() {
  const commands = create_commands();
  const ping = commands.find((command) => command.data.name === 'ping');
  const { replies, interaction } = capture_replies();

  await ping.execute(interaction);
  assert.deepEqual(replies, [{ content: 'Pong!' }]);
}

async function check_help() {
  const commands = create_commands();
  const help = commands.find((command) => command.data.name === 'help');
  const { replies, interaction } = capture_replies();

  await help.execute(interaction);
  assert.equal(replies.length, 1);
  for (const command of commands) {
    assert.ok(replies[0].content.includes(`\`/${command.data.name}\``));
    assert.ok(replies[0].content.includes(command.data.description));
  }
}

function is_chat_input_command() {
  return true;
}

function is_other_interaction() {
  return false;
}

function create_avatar_user(username, avatar_url) {
  function display_avatar_url(options) {
    assert.deepEqual(options, { size: 1024 });
    return avatar_url;
  }

  return { username, displayAvatarURL: display_avatar_url };
}

function read_component_container(reply) {
  const [container] = reply.components;
  const serialized = container.toJSON?.() ?? container;

  assert.equal(reply.flags, MessageFlags.IsComponentsV2);
  assert.equal(reply.content, undefined);
  assert.equal(reply.embeds, undefined);
  assert.deepEqual(reply.allowedMentions, { parse: [] });
  assert.equal(reply.components.length, 1);
  assert.equal(serialized.type, ComponentType.Container);
  assert.equal(serialized.components.length, 2);
  return serialized.components;
}

function assert_component_heading(component, title) {
  assert.equal(component.type, ComponentType.TextDisplay);
  assert.equal(component.content, `## ${title}`);
}

async function check_avatar() {
  const commands = create_commands();
  const avatar = commands.find((command) => command.data.name === 'avatar');
  const dispatch = create_dispatcher(commands);
  const { replies, interaction } = capture_replies();
  const selected_url = 'https://cdn.discordapp.com/avatars/1/avatar.png';
  const caller_url = 'https://cdn.discordapp.com/embed/avatars/0.png';
  const caller = create_avatar_user('caller', caller_url);
  const selected_user = create_avatar_user('selected', selected_url);
  const slash_interaction = {
    ...interaction,
    isChatInputCommand: is_chat_input_command,
    commandName: 'avatar',
    user: caller,
  };

  function get_selected_user(name) {
    assert.equal(name, 'user');
    return selected_user;
  }

  function get_no_user(name) {
    assert.equal(name, 'user');
    return null;
  }

  assert.equal(avatar.data.options[0].name, 'user');
  assert.equal(avatar.data.options[0].type, ApplicationCommandOptionType.User);
  assert.equal(Boolean(avatar.data.options[0].required), false);
  await dispatch({
    ...slash_interaction,
    options: { getUser: get_selected_user },
  });
  await dispatch({ ...slash_interaction, options: { getUser: get_no_user } });
  assert.equal(replies.length, 2);
  assert_avatar_components(replies[0], 'selected', selected_url);
  assert_avatar_components(replies[1], 'caller', caller_url);
}

function assert_avatar_components(reply, username, avatar_url) {
  const [heading, gallery] = read_component_container(reply);

  assert_component_heading(heading, `Avatar of ${username}`);
  assert.equal(gallery.type, ComponentType.MediaGallery);
  assert.equal(gallery.items.length, 1);
  assert.equal(gallery.items[0].media.url, avatar_url);
}

async function check_dispatch() {
  const dispatch = create_dispatcher(create_commands());
  const { replies, interaction } = capture_replies();
  const slash_interaction = {
    ...interaction,
    isChatInputCommand: is_chat_input_command,
  };

  await dispatch({ ...slash_interaction, commandName: 'ping' });
  await dispatch({ ...slash_interaction, commandName: 'unknown' });
  await dispatch({
    ...slash_interaction,
    isChatInputCommand: is_other_interaction,
  });

  assert.deepEqual(replies, [
    { content: 'Pong!' },
    {
      content: 'This command is unavailable.',
      flags: MessageFlags.Ephemeral,
    },
  ]);
}

async function check_server_info() {
  const commands = create_commands();
  const server_info = commands.find(
    (command) => command.data.name === 'serverinfo',
  );
  const dispatch = create_dispatcher(commands);
  const { replies, interaction } = capture_replies();
  const guild = {
    name: 'Example Server',
    id: '123456789012345679',
    memberCount: 42,
    ownerId: '123456789012345680',
    createdTimestamp: 1700000000999,
  };

  assert.deepEqual(server_info?.data.contexts, [InteractionContextType.Guild]);
  await dispatch({
    ...interaction,
    isChatInputCommand: is_chat_input_command,
    commandName: 'serverinfo',
    guild,
  });
  assert.equal(replies.length, 1);
  assert_server_info_components(replies[0], guild);
}

function assert_server_info_components(reply, guild) {
  const [heading, details] = read_component_container(reply);

  assert_component_heading(heading, 'Server information');
  assert.equal(details.type, ComponentType.TextDisplay);
  assert.deepEqual(details.content.split('\n'), [
    `**Server name:** ${guild.name}`,
    `**Server ID:** ${guild.id}`,
    '**Member count:** 42',
    '**Owner:** <@123456789012345680>',
    '**Created:** <t:1700000000:F>',
  ]);
}

async function check_server_info_without_guild() {
  const dispatch = create_dispatcher(create_commands());
  const { replies, interaction } = capture_replies();

  await dispatch({
    ...interaction,
    isChatInputCommand: is_chat_input_command,
    commandName: 'serverinfo',
    guild: null,
  });
  assert.deepEqual(replies, [
    {
      content: 'This command can only be used in a server.',
      flags: MessageFlags.Ephemeral,
    },
  ]);
}

async function check_rules() {
  const commands = create_commands();
  const rules = commands.find((command) => command.data.name === 'rules');
  const dispatch = create_dispatcher(commands);
  const { replies, interaction } = capture_replies();
  const markdown = await read_file(
    new URL('../assets/server-rules.md', import.meta.url),
    'utf8',
  );
  const expected_description = markdown
    .slice(markdown.indexOf('\n') + 1)
    .trim();
  const slash_interaction = {
    ...interaction,
    isChatInputCommand: is_chat_input_command,
    commandName: 'rules',
  };
  let heading;
  let description;

  assert.deepEqual(rules?.data.contexts, [InteractionContextType.Guild]);
  await dispatch({ ...slash_interaction, guild: { rulesChannelId: null } });
  await dispatch({ ...slash_interaction, guild: null });

  assert.equal(replies.length, 2);
  [heading, description] = read_component_container(replies[0]);
  assert_component_heading(heading, '📜・Server Rules');
  assert.equal(description.type, ComponentType.TextDisplay);
  assert.equal(description.content, expected_description);
  assert.deepEqual(replies[1], {
    content: 'This command can only be used in a server.',
    flags: MessageFlags.Ephemeral,
  });
}

function check_environment() {
  const application_id = '123456789012345678';
  const guild_id = '123456789012345679';

  assert.throws(() => read_token({}), /DISCORD_TOKEN/);
  assert.throws(() => read_command_target({}), /DISCORD_APPLICATION_ID/);
  assert.throws(
    () =>
      read_command_target({
        DISCORD_APPLICATION_ID: application_id,
        DISCORD_GUILD_ID: 'invalid',
      }),
    /DISCORD_GUILD_ID/,
  );
  assert.deepEqual(
    read_command_target({ DISCORD_APPLICATION_ID: application_id }),
    {
      application_id,
      guild_id: undefined,
    },
  );
  assert.deepEqual(
    read_command_target({
      DISCORD_APPLICATION_ID: application_id,
      DISCORD_GUILD_ID: guild_id,
    }),
    { application_id, guild_id },
  );
}

function register_tests() {
  test(
    'The dispatcher handles known and unknown slash commands',
    check_dispatch,
  );
  test(
    'The configuration validates command registration targets',
    check_environment,
  );
  test('The /ping command confirms the bot is responding', check_ping);
  test('The /help command lists the available commands', check_help);
  test('The /rules command displays the full server rules', check_rules);
  test(
    'The /avatar command displays the target or caller avatar',
    check_avatar,
  );
  test(
    'The /serverinfo command sends server details in components',
    check_server_info,
  );
  test(
    'The /serverinfo command rejects interactions outside a server',
    check_server_info_without_guild,
  );
}

register_tests();
