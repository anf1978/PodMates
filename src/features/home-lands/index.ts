// Public API of the background lands (160): the choices in My profile. src/app/home-lands.ts shows the lands.
import type { HomeLands } from "../../services/home-lands";
import { render } from "../../ui/html";
import { homeLandsView } from "./view";

export interface HomeLandsPorts {
  current(): HomeLands;
  /** Shows and saves the new choice. */
  apply(value: HomeLands): void;
}

/** Renders the choices into `container`; each applies at once. */
export function mount(container: HTMLElement, ports: HomeLandsPorts): void {
  const draw = (): void => {
    render(
      homeLandsView(ports.current(), (change) => {
        ports.apply({ ...ports.current(), ...change });
        draw();
      }),
      container,
    );
  };
  draw();
}
