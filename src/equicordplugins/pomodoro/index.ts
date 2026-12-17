/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { findOption, ApplicationCommandInputType, ApplicationCommandOptionType, sendBotMessage } from "@api/Commands";
import { definePluginSettings } from "@api/Settings";
import { Devs, TsCordDevs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";
import { showToast } from "@webpack/common";

const settings = definePluginSettings({
    focusMinutes: {
        type: OptionType.NUMBER,
        description: "Default focus duration in minutes",
        default: 25
    },
    breakMinutes: {
        type: OptionType.NUMBER,
        description: "Default break duration in minutes",
        default: 5
    },
    announceInChannel: {
        type: OptionType.BOOLEAN,
        description: "Also announce phase changes in the channel where the timer was started",
        default: false
    }
});

type Phase = "focus" | "break";

let timerId: ReturnType<typeof setTimeout> | undefined;
let currentPhase: Phase = "focus";
let endAt = 0;
let phaseMinutes = 0;
let startedFromChannelId: string | null = null;

function announce(text: string) {
    showToast({ text, duration: 5000 });
    if (settings.store.announceInChannel && startedFromChannelId) {
        sendBotMessage(startedFromChannelId, { content: text });
    }
}

function schedulePhase(phase: Phase, minutes: number) {
    currentPhase = phase;
    phaseMinutes = minutes;
    endAt = Date.now() + minutes * 60_000;

    timerId = setTimeout(() => {
        timerId = undefined;
        const nextPhase: Phase = phase === "focus" ? "break" : "focus";
        const nextMinutes = nextPhase === "focus" ? settings.store.focusMinutes : settings.store.breakMinutes;
        announce(`🍅 Pomodoro ${phase} finished! Time for a ${nextPhase} of ${nextMinutes} min.`);
        schedulePhase(nextPhase, nextMinutes);
    }, minutes * 60_000);
}

function stopTimer() {
    if (timerId !== undefined) {
        clearTimeout(timerId);
        timerId = undefined;
    }
    startedFromChannelId = null;
}

function formatRemaining() {
    const remaining = Math.max(0, endAt - Date.now());
    const minutes = Math.floor(remaining / 60_000);
    const seconds = Math.floor((remaining % 60_000) / 1000);
    return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export default definePlugin({
    name: "Pomodoro",
    authors: [TsCordDevs.imfliby],
    description: "Pomodoro focus timer with /pomo start, /pomo stop and /pomo status. Cycles between focus and break phases automatically.",
    tags: ["Utility"],
    settings,
    commands: [
        {
            name: "pomo",
            description: "Start, stop or check the Pomodoro timer",
            inputType: ApplicationCommandInputType.BOT,
            options: [
                {
                    name: "action",
                    description: "What to do",
                    type: ApplicationCommandOptionType.STRING,
                    required: true,
                    choices: [
                        { name: "start", label: "start", value: "start" },
                        { name: "stop", label: "stop", value: "stop" },
                        { name: "status", label: "status", value: "status" }
                    ]
                },
                {
                    name: "focus",
                    description: "Focus duration in minutes (default from plugin settings)",
                    type: ApplicationCommandOptionType.INTEGER,
                    required: false
                },
                {
                    name: "break",
                    description: "Break duration in minutes (default from plugin settings)",
                    type: ApplicationCommandOptionType.INTEGER,
                    required: false
                }
            ],
            execute: (opts, ctx) => {
                const action: string = findOption(opts, "action", "status");
                if (action === "start") {
                    stopTimer();
                    const focus = Math.max(1, findOption(opts, "focus", settings.store.focusMinutes));
                    const brk = Math.max(1, findOption(opts, "break", settings.store.breakMinutes));
                    settings.store.focusMinutes = focus;
                    settings.store.breakMinutes = brk;
                    startedFromChannelId = ctx.channel.id;
                    schedulePhase("focus", focus);
                    sendBotMessage(ctx.channel.id, {
                        content: `🍅 Pomodoro started: **${focus} min focus**, then **${brk} min break**. Use /pomo stop to cancel.`
                    });
                    return;
                }
                if (action === "stop") {
                    if (timerId === undefined) {
                        sendBotMessage(ctx.channel.id, { content: "No Pomodoro timer is running." });
                        return;
                    }
                    stopTimer();
                    sendBotMessage(ctx.channel.id, { content: "Pomodoro timer stopped." });
                    return;
                }
                if (timerId === undefined) {
                    sendBotMessage(ctx.channel.id, { content: "No Pomodoro timer is running. Use /pomo start to begin one." });
                    return;
                }
                sendBotMessage(ctx.channel.id, {
                    content: `⏱️ **${currentPhase}** phase, **${formatRemaining()}** remaining.`
                });
            }
        }
    ],
    stop() {
        stopTimer();
    }
});
