import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Button } from "../src/app/components/ui/button";
import { Dialog, DialogTrigger } from "../src/app/components/ui/dialog";

describe("button snow-cap eligibility", () => {
  it("keeps the snow marker when a dialog trigger overrides data-slot", () => {
    const html = renderToStaticMarkup(
      createElement(
        Dialog,
        null,
        createElement(
          DialogTrigger,
          { asChild: true },
          createElement(Button, null, "Add Event"),
        ),
      ),
    );
    expect(html).toContain('data-slot="dialog-trigger"');
    expect(html).toContain('data-snow-cap="true"');
  });

  it("only marks primary buttons for snow caps", () => {
    expect(
      renderToStaticMarkup(createElement(Button, null, "Create")),
    ).toContain('data-snow-cap="true"');
    for (const variant of [
      "ghost",
      "outline",
      "destructive",
      "secondary",
      "link",
    ] as const) {
      expect(
        renderToStaticMarkup(createElement(Button, { variant }, "Action")),
      ).not.toContain('data-snow-cap="true"');
    }
  });
});
