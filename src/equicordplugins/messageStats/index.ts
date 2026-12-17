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
import { ChannelStore } from "@webpack/common";

const STORE_KEY = "tscord-message-stats";

const counts = new Map<string, number>();
let dirty = false;

function channelName(id: string) {
    return ChannelStore.getChannel(id)?.name ?? id;
}

function topChannels(limit: number) {
    return [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit);
}

async function save() {
    if (!dirty) return;
    dirty = false;
    await DataStore.set(STORE_KEY, [...counts.entries()]);
}

async function load() {
    const stored = await DataStore.get<[string, number][]>(STORE_KEY);
    if (stored) {
        for (const [id, count] of stored) counts.set(id, count);
    }
}

export default definePlugin({
    name: "MessageStats",
    authors: [TsCordDevs.imfliby],
    description: "Tracks how many messages you send per channel. Use /msgstats to see your most active channels.",
    tags: ["Utility"],
    commands: [
        {
            name: "msgstats",
            description: "Show the channels where you send the most messages",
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
                    sendBotMessage(ctx.channel.id, { content: "📊 Message stats cleared." });
                    return;
                }
                if (counts.size === 0) {
                    sendBotMessage(ctx.channel.id, { content: "📊 No stats recorded yet — send some messages first!" });
                    return;
                }
                const lines = topChannels(5).map(([id, count], i) => `**${i + 1}.** #${channelName(id)} — **${count}** message${count === 1 ? "" : "s"}`);
                sendBotMessage(ctx.channel.id, {
                    content: `📊 **Your most active channels** (total: ${[...counts.values()].reduce((a, b) => a + b, 0)})\n${lines.join("\n")}`
                });
            }
        }
    ],
    start() {
        load();
        this.preSend = addMessagePreSendListener(channelId => {
            counts.set(channelId, (counts.get(channelId) ?? 0) + 1);
            dirty = true;
        });
        this.saveInterval = setInterval(save, 30_000);
    },
    stop() {
        removeMessagePreSendListener(this.preSend);
        clearInterval(this.saveInterval);
        save();
    }
});
