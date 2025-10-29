import { EmbedBuilder } from 'discord.js';

export function makeInfo(title, description) {
  return new EmbedBuilder().setColor(0x2f3136).setTitle(title).setDescription(description);
}
export function makeSuccess(title, description) {
  return new EmbedBuilder().setColor(0x57F287).setTitle(title).setDescription(description);
}
export function makeWarn(title, description) {
  return new EmbedBuilder().setColor(0xFEE75C).setTitle(title).setDescription(description);
}
export function makeError(title, description) {
  return new EmbedBuilder().setColor(0xED4245).setTitle(title).setDescription(description);
}
