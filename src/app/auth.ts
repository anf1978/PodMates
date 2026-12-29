// Mounts the account bar and sign-in dialog with the shared dialog primitives.
import { configureAuth, mount, updateAuthBar } from "../features/auth";
import { forgetForm } from "../features/deck-form";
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
});
// The cloud listener also updates the bar when Firebase settles.
updateAuthBar();
