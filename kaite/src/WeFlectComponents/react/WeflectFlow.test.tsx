import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { WeflectFlow } from "./WeflectFlow";
import type { ReflectionServer } from "../server/types";
import { fireEvent } from "@testing-library/react";
import { validLog } from "../../testData/validLog";

/**
 * Creates a mock server for testing.
 */
const mockServer: ReflectionServer = {
    createSession: jest.fn().mockResolvedValue("test-session"),
    sendMessage: jest.fn().mockResolvedValue(undefined),
};

/**
 * A host that already imported the log skips the import screen and starts at the redaction review.
 */
test("Starts at the redaction review when given an initial log", () => {
    render(<WeflectFlow server={mockServer} initialLog={validLog} />);
    expect(document.getElementById("s-import")).toBeNull();
    expect(document.getElementById("s-redact")).toHaveClass("active");
    expect(screen.getByRole("heading", { name: "What stays private" })).toBeInTheDocument();
});

/**
 * With no import screen to return to, Back on the redaction review hands control to the host.
 */
test("Back on the redaction review calls onExit when given an initial log", () => {
    const onExit = jest.fn();
    render(<WeflectFlow server={mockServer} initialLog={validLog} onExit={onExit} />);
    const redact = document.getElementById("s-redact") as HTMLElement;
    fireEvent.click(within(redact).getByRole("button", { name: "Back" }));
    expect(onExit).toHaveBeenCalledTimes(1);
});

/**
 * Continuing from the redaction review builds the profile and shows the dashboard.
 */
test("Continues from the redaction review to the profile dashboard", () => {
    window.scrollTo = jest.fn();
    render(<WeflectFlow server={mockServer} initialLog={validLog} />);
    fireEvent.click(screen.getByRole("button", { name: "Looks right, continue" }));
    expect(document.getElementById("s-redact")).not.toHaveClass("active");
    expect(document.getElementById("s-profile")).toHaveClass("active");
});
