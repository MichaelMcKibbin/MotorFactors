import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { expect, it } from "vitest";
import GlobalError from "@/app/global-error";

it("shows a safe unavailable message without exposing error details", () => {
  const html = renderToStaticMarkup(
    createElement(GlobalError, { error: new Error("private database connection detail"), reset: () => undefined }),
  );
  expect(html).toContain("Service temporarily unavailable");
  expect(html).not.toContain("private database connection detail");
});
