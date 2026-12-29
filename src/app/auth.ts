// Mounts the account bar and sign-in dialog with the shared dialog primitives.
import { configureAuth, mount, updateAuthBar } from "../features/auth";
import { forgetForm } from "../features/deck-form";
import { setAccountName } from "../services/deck-form";
import { onAuthChange } from "../services/cloud/session";
import { showActionConfirmModal } from "../ui/confirm";
import { closeTryADeckModal, openTadOverlay } from "../ui/tad-modal";

configureAuth({
  open: () => openTadOverlay().modal,
  close: () => closeTryADeckModal(),
  confirm: (message, label, action) => showActionConfirmModal(message, label, action),
});

mount();

// Signing out also forgets the deck kept for a reload: the phone may be shared.
let signedIn = false;
onAuthChange((user) => {
  if (signedIn && !user) forgetForm();
  signedIn = !!user;
  const account = user && !user.isAnonymous ? user : null;
  setAccountName(account?.displayName ?? "");
  // Only a saved deck can be secret, and only an account saves decks.
  const secret = document.getElementById("deckSecretRow");
  if (secret) secret.hidden = !account;
});
// The cloud listener also updates the bar when Firebase settles.
updateAuthBar();
