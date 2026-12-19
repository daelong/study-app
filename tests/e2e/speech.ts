import type { Page } from "@playwright/test";

export async function mockSpeech(page: Page) {
  await page.addInitScript(() => {
    let current: SpeechSynthesisUtterance | undefined;
    const voices = [
      { lang: "en-US", localService: false },
      { lang: "ko-KR", localService: true },
      { lang: "en-GB", localService: true },
      { lang: "en-US", localService: true },
    ];
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        text: string;
        constructor(text: string) {
          this.text = text;
        }
      },
    });
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => voices,
        cancel() {
          current = undefined;
          delete document.body.dataset.spokenText;
        },
        speak(u: SpeechSynthesisUtterance) {
          if (current) throw new Error("Previous speech still active");
          current = u;
          document.body.dataset.speechMode =
            Reflect.get(navigator, "audioSession")?.type ?? "unsupported";
          document.body.dataset.spoken = [
            u.lang,
            u.voice?.localService,
            u.rate,
          ].join(" ");
          document.body.dataset.spokenText = u.text;
        },
      },
    });
    window.addEventListener("finish-speech", () => {
      current?.onend?.(new Event("end") as SpeechSynthesisEvent);
      current = undefined;
      delete document.body.dataset.spokenText;
    });
    window.addEventListener("interrupt-speech", () => {
      current?.onerror?.({ error: "interrupted" } as SpeechSynthesisErrorEvent);
      current = undefined;
      delete document.body.dataset.spokenText;
    });
  });
}
