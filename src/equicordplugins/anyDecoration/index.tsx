/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { addContextMenuPatch, NavContextMenuPatchCallback, removeContextMenuPatch } from "@api/ContextMenu";
import { definePluginSettings } from "@api/Settings";
import { Devs, TsCordDevs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";
import { Menu, showToast, UserStore } from "@webpack/common";
import { JSX } from "react";

const PRESET_URL_REGEX = /avatar-decoration-presets\/([a-z0-9_]+)\.png/i;
const ASSET_REGEX = /^[a-z0-9_]+$/i;

export function decorationUrl(asset: string) {
    return `https://cdn.discordapp.com/avatar-decoration-presets/${asset}.png?size=96&passthrough=false`;
}

export function parseAsset(input: string): string | null {
    const value = input.trim();
    if (!value) return null;

    const fromUrl = value.match(PRESET_URL_REGEX);
    if (fromUrl) return fromUrl[1];

    return ASSET_REGEX.test(value) ? value : null;
}

const settings = definePluginSettings({
    enabled: {
        type: OptionType.BOOLEAN,
        description: "Apply the chosen decoration locally (only you can see it)",
        default: true
    },
    asset: {
        type: OptionType.STRING,
        description: "Decoration asset — paste an asset hash or a cdn.discordapp.com avatar-decoration-presets URL",
        default: "",
        placeholder: "a_d3b2d09c5b35ad706db3 or https://cdn.discordapp.com/avatar-decoration-presets/...png"
    },
    preview: {
        type: OptionType.COMPONENT,
        description: "Current decoration preview",
        component: () => {
            const { asset, enabled } = settings.use(["asset", "enabled"]);
            const url = asset ? decorationUrl(asset) : null;
            return (
                <div>
                    {url
                        ? <img src={url} alt="Decoration preview" style={{ width: 96, height: 96 }} />
                        : <span>No decoration set. Right-click a user (or yourself) and pick "Equip this avatar decoration (local only)", or paste an asset above.</span>}
                    {url && !enabled && <span style={{ display: "block", marginTop: 4 }}>The decoration is currently disabled.</span>}
                </div>
            );
        }
    }
});

interface AvatarDecoration {
    asset: string;
    skuId: string;
}

function useFakeDecoration(user: { id: string; }): AvatarDecoration | undefined {
    const { asset, enabled } = settings.use(["asset", "enabled"]);
    if (!enabled || !asset) return undefined;
    if (user.id !== UserStore.getCurrentUser()?.id) return undefined;
    return { asset, skuId: "0" };
}

const UserContext: NavContextMenuPatchCallback = (children, { user }: { user?: { id: string; avatarDecorationData?: { asset: string; }; }; }) => {
    if (!user) return;

    const target = UserStore.getUser(user.id);
    const theirAsset = (target as { avatarDecorationData?: { asset: string; }; } | null)?.avatarDecorationData?.asset;

    if (theirAsset) {
        children.push(
            <Menu.MenuItem
                id="tscord-anydecor-use"
                label="Equip this avatar decoration (local only)"
                action={() => {
                    settings.store.asset = theirAsset;
                    showToast({ text: "Decoration equipped locally — only you can see it." });
                }}
            />
        );
    }

    if (settings.store.asset) {
        children.push(
            <Menu.MenuItem
                id="tscord-anydecor-remove"
                label="Remove my local decoration"
                color="danger"
                action={() => {
                    settings.store.asset = "";
                    showToast({ text: "Local decoration removed." });
                }}
            />
        );
    }
};

export default definePlugin({
    name: "AnyDecoration",
    authors: [TsCordDevs.imfliby],
    description: "Equip any Discord avatar decoration locally: right-click any user with a decoration and equip it, or paste an asset hash. Everything stays client-side — other people never see it. Disable the Decor plugin while using this one.",
    tags: ["Appearance", "Customisation"],
    authorsNote: "Fully client-side: no request is sent to Discord, other users and Discord itself never see the fake decoration.",
    settings,
    patches: [
        {
            find: "isAvatarDecorationAnimating:",
            group: true,
            replacement: [
                {
                    match: /(?<=\.avatarDecoration,guildId:\i\}\)\),)(?<=user:(\i).+?)/,
                    replace: "vcAnyDecor=$self.useFakeDecoration($1),"
                },
                {
                    match: /(?<={avatarDecoration:).{1,20}?(?=,)(?<=avatarDecorationOverride:(\i).+?)/,
                    replace: "$1===void 0?vcAnyDecor??($&):$1"
                },
                {
                    match: /(?<=size:\i}\),\[)/,
                    replace: "vcAnyDecor,"
                }
            ]
        },
        {
            find: "#{intl::USER_PROFILE_ACCOUNT_POPOUT_BUTTON_A11Y_LABEL}",
            replacement: {
                match: /(?<=\i\)\({avatarDecoration:)\i(?=,)(?<=currentUser:(\i).+?)/,
                replace: "$self.useFakeDecoration($1)??$&"
            }
        },
        ...[
            "#{intl::COLLECTIBLES_NAMEPLATE_PREVIEW_A11Y}",
            "#{intl::COLLECTIBLES_PROFILE_PREVIEW_A11Y}"
        ].map(find => ({
            find,
            replacement: {
                match: /(?<=userValue:)((\i(?:\.author)?)\?\.avatarDecoration)/,
                replace: "$self.useFakeDecoration($2)??$1"
            }
        }))
    ],
    start() {
        addContextMenuPatch("user-context", UserContext);
    },
    stop() {
        removeContextMenuPatch("user-context", UserContext);
    }
});
