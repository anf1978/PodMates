// The avatar dialog: a picture (initials, one of our symbols or a card's art), a colour and a frame, with a
// live preview. Nothing is saved until Save.
import { loadMyBadges } from "../../services/badges";
import { artCredit } from "../../services/card-art";
import { pageCardSource } from "../../services/card-data";
import { loadPodMembers } from "../../services/cloud/members";
import { loadMyPods } from "../../services/cloud/pods";
import { updateMyAvatar } from "../../services/cloud/profile";
import { reportError } from "../../services/report-error";
import { avatarArt, avatarFace, frameShape, symbolIcon } from "../../ui/avatar";
import {
  AVATAR_COLORS,
  AVATAR_FRAMES,
  avatarFor,
  avatarHex,
  avatarPicture,
  defaultColor,
  type Avatar,
  type AvatarColor,
  type AvatarKind,
} from "../../ui/avatar-model";
import { AVATAR_SYMBOLS } from "../../ui/avatar-symbols";
import { findBadge, latestBadges, type Badge } from "../../ui/badge-model";
import { badgePicture } from "../../ui/badge-shelf";
import { wireCardSearch } from "../../ui/card-search";
import { html, nothing, render, styleMap, type TemplateResult } from "../../ui/html";
import { openTadOverlay } from "../../ui/tad-modal";
import { showToast } from "../../ui/toast";
import { errorMessage } from "./account";

/** Scryfall's art crops are about this much wider than tall, which is how far they slide sideways. */
const ART_RATIO = 1.37;
const KINDS: readonly { key: AvatarKind; label: string }[] = [
  { key: "symbol", label: "Symbol" },
  { key: "art", label: "Card art" },
  { key: "badge", label: "Badge" },
  { key: "initials", label: "Initials" },
];

export interface PickerState {
  avatar: Avatar;
  /** The chosen card's art, once found. */
  art: string | null;
  artMissing: boolean;
  /** Podmates' names by the colour they chose. */
  taken: ReadonlyMap<AvatarColor, readonly string[]>;
  /** The badges I have earned, once read. */
  badges: readonly Badge[] | null;
  saving: boolean;
  status: string;
}

export interface PickerActions {
  change(part: Partial<Avatar>): void;
  surprise(): void;
  save(): void;
  close(): void;
}

const pick = <T>(list: readonly T[], random: () => number): T =>
  list[Math.floor(random() * list.length)]!;

/** A random symbol, frame and colour, avoiding the podmates' colours while any other is left. */
export function surpriseAvatar(
  from: Avatar,
  taken: PickerState["taken"],
  random: () => number = Math.random,
): Avatar {
  const free = AVATAR_COLORS.filter((color) => !taken.has(color.id));
  return {
    ...from,
    kind: "symbol",
    symbol: pick(
      AVATAR_SYMBOLS.filter((symbol) => symbol.id !== from.symbol),
      random,
    ).id,
    color: pick(free.length ? free : AVATAR_COLORS, random).id,
    frame: pick(AVATAR_FRAMES, random).id,
  };
}

/** Where the art's centre moves when the preview is dragged by (dx, dy) of its own width. */
export function dragged(avatar: Avatar, dx: number, dy: number): Pick<Avatar, "x" | "y"> {
  const move = (at: number, delta: number, room: number) =>
    room <= 0.01 ? at : Math.min(100, Math.max(0, at - (delta / room) * 100));
  return {
    x: move(avatar.x, dx, avatar.zoom * ART_RATIO - 1),
    y: move(avatar.y, dy, avatar.zoom - 1),
  };
}

function slider(
  label: string,
  id: string,
  value: number,
  [min, max, step]: [number, number, number],
  set: (value: number) => void,
  disabled = false,
) {
  return html`<label class="avatar-slider" for=${id}
    ><span>${label}</span
    ><input
      type="range"
      id=${id}
      min=${min}
      max=${max}
      step=${step}
      .value=${String(value)}
      ?disabled=${disabled}
      @input=${(event: Event) => set(Number((event.currentTarget as HTMLInputElement).value))}
  /></label>`;
}

function symbolGrid(avatar: Avatar, actions: PickerActions) {
  return html`<div class="avatar-grid" role="group" aria-label="Symbols">
    ${AVATAR_SYMBOLS.map((symbol) => {
      const on = avatar.symbol === symbol.id;
      return html`<button
        type="button"
        class=${`avatar-option${on ? " avatar-option-on" : ""}`}
        data-symbol=${symbol.id}
        aria-label=${symbol.name}
        aria-pressed=${on ? "true" : "false"}
        @click=${() => actions.change({ symbol: symbol.id })}
      >
        ${symbolIcon(symbol.id)}
      </button>`;
    })}
  </div>`;
}

function badgeGrid(state: PickerState, actions: PickerActions) {
  const { badges, avatar } = state;
  if (!badges) return html`<p class="avatar-note" role="status">Loading your badges…</p>`;
  if (!badges.length)
    return html`<p class="avatar-note">
      You haven't earned a badge yet. My profile shows how to earn each one.
    </p>`;
  return html`<div class="badge-choice" role="group" aria-label="Your badges">
    ${badges.map(
      (badge) =>
        html`<button
          type="button"
          class="badge-tile"
          data-badge=${badge.id}
          aria-pressed=${avatar.badge === badge.id ? "true" : "false"}
          @click=${() => actions.change({ badge: badge.id })}
        >
          <span class="badge-square">${badgePicture(badge)}</span>
          <span class="badge-name">${badge.name}</span>
        </button>`,
    )}
  </div>`;
}

function artControls(state: PickerState, actions: PickerActions) {
  const { avatar } = state;
  if (!avatar.card)
    return html`<p class="avatar-note">Search for any card to use its art. Your commander?</p>`;
  if (!state.art)
    return html`<p class="avatar-note" role="status">
      ${
        state.artMissing
          ? `Couldn't load the art for ${avatar.card}. Try again or pick another card.`
          : `Loading ${avatar.card}…`
      }
    </p>`;
  return html`<p class="avatar-note"><strong>${avatar.card}</strong></p>
    ${slider("Zoom", "avatarZoom", avatar.zoom, [1, 3, 0.05], (zoom) => actions.change({ zoom }))}
    ${slider("Left and right", "avatarX", avatar.x, [0, 100, 1], (x) => actions.change({ x }))}
    ${slider(
      "Up and down",
      "avatarY",
      avatar.y,
      [0, 100, 1],
      (y) => actions.change({ y }),
      avatar.zoom === 1,
    )}
    <p class="avatar-note">You can also drag the picture at the top.</p>`;
}

export function pickerTemplate(
  state: PickerState,
  name: string,
  actions: PickerActions,
): TemplateResult {
  const { avatar, taken } = state;
  const badge = avatar.kind === "badge" ? findBadge(avatar.badge) : undefined;
  const art = badge?.art || state.art || undefined;
  const face = () => avatarFace(avatar, name, avatarHex(avatar.color), art);
  const using = taken.get(avatar.color) || [];
  const credit = badge || (avatar.kind === "art" && art) ? artCredit([avatarPicture(avatar)]) : "";
  return html`<button class="tad-close" @click=${() => actions.close()}>Close ×</button>
    <h2 class="avatar-title">Your avatar</h2>
    <div class="avatar-stage">
      <span class="avatar-preview" id="avatarPreview" aria-hidden="true">${face()}</span>
      <span class="avatar-samples">
        <span class="avatar-sample-row" aria-hidden="true"
          ><span class="avatar-sample-m">${face()}</span
          ><span class="avatar-sample-s">${face()}</span></span
        >
        <span class="avatar-name">${name}</span>
        <button
          type="button"
          class="ghost"
          id="avatarSurpriseBtn"
          @click=${() => actions.surprise()}
        >
          Surprise me
        </button>
      </span>
    </div>

    <h3 class="avatar-heading">Picture</h3>
    <div class="avatar-tabs" role="group" aria-label="Kind of picture">
      ${KINDS.map(
        ({ key, label }) =>
          html`<button
            type="button"
            class=${`avatar-tab${avatar.kind === key ? " avatar-tab-on" : ""}`}
            data-avatar-kind=${key}
            aria-pressed=${avatar.kind === key ? "true" : "false"}
            @click=${() => actions.change({ kind: key })}
          >
            ${label}
          </button>`,
      )}
    </div>
    ${avatar.kind === "symbol" ? symbolGrid(avatar, actions) : nothing}
    ${avatar.kind === "badge" ? badgeGrid(state, actions) : nothing}
    <div class="avatar-art" ?hidden=${avatar.kind !== "art"}>
      <div id="avatarCardResults"></div>
      <input
        id="avatarCardInput"
        type="text"
        class="avatar-input"
        placeholder="Search for a card"
        aria-label="Search for a card"
      />
      ${artControls(state, actions)}
    </div>
    ${
      avatar.kind === "initials"
        ? html`<p class="avatar-note">Taken from your display name.</p>`
        : nothing
    }

    <h3 class="avatar-heading">Colour</h3>
    <div class="avatar-colors" role="group" aria-label="Colour">
      ${AVATAR_COLORS.map((color) => {
        const on = avatar.color === color.id;
        const owners = taken.get(color.id) || [];
        return html`<button
          type="button"
          class=${`avatar-color${on ? " avatar-color-on" : ""}${owners.length ? " avatar-color-taken" : ""}`}
          style=${styleMap({ "--av-color": color.hex })}
          data-color=${color.id}
          aria-label=${owners.length ? `${color.name}, used by ${owners.join(", ")}` : color.name}
          aria-pressed=${on ? "true" : "false"}
          @click=${() => actions.change({ color: color.id })}
        ></button>`;
      })}
    </div>
    <p class="avatar-note" role="status">
      ${
        using.length
          ? `${using.join(", ")} ${using.length === 1 ? "uses" : "use"} this colour too. You can share it: charts show one of you in a nearby shade.`
          : taken.size
            ? "A dot marks the colours your podmates use."
            : "Your ring, and your dots and bars in the pod profile."
      }
    </p>

    <h3 class="avatar-heading">Frame</h3>
    <div class="avatar-frames" role="group" aria-label="Frame">
      ${AVATAR_FRAMES.map((frame) => {
        const on = avatar.frame === frame.id;
        return html`<button
          type="button"
          class=${`avatar-frame${on ? " avatar-option-on" : ""}`}
          data-frame=${frame.id}
          aria-pressed=${on ? "true" : "false"}
          @click=${() => actions.change({ frame: frame.id })}
        >
          <i style=${styleMap({ clipPath: frameShape(frame.id) })}></i>${frame.name}
        </button>`;
      })}
    </div>

    <button
      type="button"
      id="avatarSaveBtn"
      class="avatar-save"
      ?disabled=${state.saving}
      @click=${() => actions.save()}
    >
      ${state.saving ? "Saving…" : "Save avatar"}
    </button>
    <p class="status err avatar-status" role="alert">${state.status}</p>
    ${credit ? html`<p class="avatar-credit">${credit}</p>` : nothing}`;
}

function wireDrag(preview: HTMLElement, state: PickerState, change: PickerActions["change"]) {
  let last: { x: number; y: number } | null = null;
  preview.addEventListener("pointerdown", (event) => {
    if (state.avatar.kind !== "art" || !state.art) return;
    last = { x: event.clientX, y: event.clientY };
    preview.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  });
  preview.addEventListener("pointermove", (event) => {
    if (!last) return;
    const width = preview.clientWidth || 1;
    change(
      dragged(state.avatar, (event.clientX - last.x) / width, (event.clientY - last.y) / width),
    );
    last = { x: event.clientX, y: event.clientY };
  });
  for (const end of ["pointerup", "pointercancel"])
    preview.addEventListener(end, () => {
      last = null;
    });
}

/** Which colours the people in any of my pods chose. */
async function podmatesColors(uid: string): Promise<Map<AvatarColor, string[]>> {
  const taken = new Map<AvatarColor, string[]>();
  const pods = await loadMyPods();
  const lists = await Promise.all(pods.map((pod) => loadPodMembers(pod.id)));
  const names = new Map(
    lists.flat().map((member) => [member.uid, member.displayLabel || member.displayName]),
  );
  for (const [member, name] of names) {
    const color = avatarFor(member)?.color;
    if (color && member !== uid) taken.set(color, [...(taken.get(color) || []), name]);
  }
  return taken;
}

/** `badge` opens the dialog with that badge chosen, in a square frame. */
export function openAvatarPicker(uid: string, name: string, badge?: string): void {
  const { modal, handle } = openTadOverlay({
    stacked: true,
    id: "avatarOverlay",
    modalStyle: "max-width:460px",
  });
  const state: PickerState = {
    avatar: avatarFor(uid) ?? {
      kind: "symbol",
      symbol: AVATAR_SYMBOLS[0]!.id,
      card: "",
      x: 50,
      y: 40,
      zoom: 1.3,
      color: defaultColor(uid),
      frame: "round",
    },
    art: null,
    artMissing: false,
    taken: new Map(),
    badges: null,
    saving: false,
    status: "",
  };
  if (findBadge(badge)) state.avatar = { ...state.avatar, kind: "badge", badge, frame: "square" };
  const draw = (): void => {
    if (handle.isOpen) render(pickerTemplate(state, name, actions), modal);
  };
  const loadArt = async (): Promise<void> => {
    const { card } = state.avatar;
    if (!card) return;
    Object.assign(state, { art: null, artMissing: false });
    draw();
    const art = await avatarArt(card);
    if (state.avatar.card !== card) return;
    Object.assign(state, { art, artMissing: !art });
    draw();
  };
  const actions: PickerActions = {
    change(part) {
      state.avatar = { ...state.avatar, ...part };
      state.status = "";
      draw();
    },
    surprise: () => actions.change(surpriseAvatar(state.avatar, state.taken)),
    close: () => handle.close(),
    async save() {
      if (state.saving) return;
      const { kind, card, badge } = state.avatar;
      if (kind === "art" && !card) {
        state.status = "Choose a card first.";
        return draw();
      }
      if (kind === "badge" && !badge) {
        state.status = "Choose a badge first.";
        return draw();
      }
      Object.assign(state, { saving: true, status: "" });
      draw();
      try {
        const everywhere = await updateMyAvatar(state.avatar);
        handle.close();
        showToast(
          everywhere
            ? "Avatar saved. Your podmates will see it."
            : "Avatar saved, but not in all your pods. Save it again to retry.",
        );
      } catch (error) {
        reportError(error, { operation: "cloud", userTriggered: true });
        Object.assign(state, { saving: false, status: "Could not save: " + errorMessage(error) });
        draw();
      }
    },
  };
  draw();
  wireCardSearch({
    input: modal.querySelector<HTMLInputElement>("#avatarCardInput")!,
    results: modal.querySelector<HTMLElement>("#avatarCardResults")!,
    source: pageCardSource,
    onPick: (card) => {
      actions.change({ card: card.n, x: 50, y: 40, zoom: 1.3 });
      void loadArt();
    },
  });
  wireDrag(modal.querySelector<HTMLElement>("#avatarPreview")!, state, actions.change);
  void loadArt();
  loadMyBadges()
    .then((held) => {
      state.badges = latestBadges(held);
      draw();
    })
    .catch((error: unknown) => {
      reportError(error, { operation: "cloud" });
      state.badges = [];
      draw();
    });
  podmatesColors(uid)
    .then((taken) => {
      state.taken = taken;
      draw();
    })
    .catch((error: unknown) => reportError(error, { operation: "cloud" }));
}
