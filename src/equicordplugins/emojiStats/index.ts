/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, sendBotMessage } from "@api/Commands";
import { DataStore } from "@api/index";
import { addMessagePreSendListener, removeMessagePreSendListener } from "@api/MessageEvents";
import { Devs, TsCordDevs } from "@utils/constants";
import definePlugin from "@utils/types";

const STORE_KEY = "tscord-emoji-stats";

const CUSTOM_EMOJI_REGEX = /<a?:(\w+):\d+>/g;
const UNICODE_EMOJI_REGEX = /\p{Extended_Pictographic}/gu;

const counts = new Map<string, number>();
let dirty = false;

function countEmoji(emoji: string) {
    counts.set(emoji, (counts.get(emoji) ?? 0) + 1);
}

function trackMessage(content: string) {
    for (const match of content.matchAll(CUSTOM_EMOJI_REGEX)) {
        countEmoji(`:${match[1]}:`);
    }
    for (const match of content.matchAll(UNICODE_EMOJI_REGEX)) {
        countEmoji(match[0]);
    }
    dirty = true;
}

async function save() {
    if (!dirty) return;
    dirty = false;
    await DataStore.set(STORE_KEY, [...counts.entries()]);
}

async function load() {
    const stored = await DataStore.get<[string, number][]>(STORE_KEY);
    if (stored) {
        for (const [emoji, count] of stored) counts.set(emoji, count);
    }
}

export default definePlugin({
    name: "EmojiStats",
    authors: [TsCordDevs.imfliby],
    description: "Tracks the emojis you use the most. Use /emojistats to see your top emojis.",
    tags: ["Utility", "Fun"],
    commands: [
        {
            name: "emojistats",
            description: "Show the emojis you use the most",
            inputType: ApplicationCommandInputType.BOT,
            options: [
                {
                    name: "reset",
                    description: "Clear all recorded stats",
                    type: ApplicationCommandOptionType.BOOLEAN,
                    required: false
                }
            ],
            execute: async (opts, ctx) => {
                if (findOption(opts, "reset", false)) {
                    counts.clear();
                    dirty = true;
                    await save();
                    sendBotMessage(ctx.channel.id, { content: "📊 Emoji stats cleared." });
                    return;
                }
                if (counts.size === 0) {
                    sendBotMessage(ctx.channel.id, { content: "📊 No emoji stats recorded yet — send some emojis first!" });
                    return;
                }
                const top = [...counts.entries()]
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 10)
                    .map(([emoji, count]) => `${emoji} — **${count}**`);
                sendBotMessage(ctx.channel.id, {
                    content: `📊 **Your top emojis**\n${top.join("\n")}`
                });
            }
        }
    ],
    start() {
        load();
        this.preSend = addMessagePreSendListener((_, message) => {
            trackMessage(message.content ?? "");
        });
        this.saveInterval = setInterval(save, 30_000);
    },
    stop() {
        removeMessagePreSendListener(this.preSend);
        clearInterval(this.saveInterval);
        save();
    }
});
