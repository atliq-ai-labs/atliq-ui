import { act, createEvent, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FileDropzone, validateFile } from "../src";

function file(name: string, size = 100, type = "") {
  const f = new File(["x".repeat(Math.min(size, 10))], name, { type });
  Object.defineProperty(f, "size", { value: size });
  return f;
}

function drop(zone: HTMLElement, files: File[]) {
  const event = createEvent.drop(zone);
  Object.defineProperty(event, "dataTransfer", { value: { files, types: ["Files"], dropEffect: "none" } });
  fireEvent(zone, event);
}

describe("validateFile", () => {
  it("checks extensions, MIME types and size", () => {
    expect(validateFile(file("a.pdf"), [".pdf", ".md"], undefined)).toBeNull();
    expect(validateFile(file("A.PDF"), [".pdf"], undefined)).toBeNull();
    expect(validateFile(file("a.xlsx"), [".pdf", ".md"], undefined)).toMatch(/a\.xlsx is not supported\. Accepted: \.pdf, \.md/);
    expect(validateFile(file("a.png", 5, "image/png"), ["image/*"], undefined)).toBeNull();
    expect(validateFile(file("a.txt", 5, "text/plain"), ["image/*"], undefined)).not.toBeNull();
    expect(validateFile(file("a.txt", 5, "text/plain"), ["text/plain"], undefined)).toBeNull();
    expect(validateFile(file("big.pdf", 3 * 1024 * 1024), [".pdf"], 2 * 1024 * 1024)).toMatch(/big\.pdf is 3\.0 MB, over the 2\.0 MB limit/);
    expect(validateFile(file("any.bin", 10), undefined, undefined)).toBeNull();
    expect(validateFile(file("any.bin", 10), [], 100)).toBeNull();
  });
});

describe("FileDropzone", () => {
  it("renders the drop zone, a button for the file input and a hint", () => {
    render(<FileDropzone accept={[".pdf", ".md"]} maxSize={20 * 1024 * 1024} />);
    expect(screen.getByTestId("au-dropzone")).toHaveClass("au-dropzone");
    expect(screen.getByText("Drop files here")).toHaveClass("au-dropzone__title");
    expect(screen.getByText(/\.pdf, \.md, up to 20 MB each/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Choose files" })).toBeInTheDocument();
    const input = document.querySelector("input[type=file]") as HTMLInputElement;
    expect(input).toHaveAttribute("accept", ".pdf,.md");
    expect(input).toHaveAttribute("multiple");
  });

  it("the button opens the file picker", async () => {
    const user = userEvent.setup();
    render(<FileDropzone />);
    const input = document.querySelector("input[type=file]") as HTMLInputElement;
    const click = vi.spyOn(input, "click");
    await user.click(screen.getByRole("button", { name: "Choose files" }));
    expect(click).toHaveBeenCalledTimes(1);
  });

  it("accepts files from the input and lists them with remove buttons", async () => {
    const user = userEvent.setup();
    const onFilesAccepted = vi.fn();
    const onRemove = vi.fn();
    render(<FileDropzone accept={[".pdf", ".md"]} onFilesAccepted={onFilesAccepted} onRemove={onRemove} />);
    const input = document.querySelector("input[type=file]") as HTMLInputElement;
    await user.upload(input, [file("policy.pdf", 2048), file("notes.md", 10)]);
    expect(onFilesAccepted).toHaveBeenCalledTimes(1);
    expect(onFilesAccepted.mock.calls[0]?.[0]).toHaveLength(2);
    const list = screen.getByRole("list", { name: "Files" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("policy.pdf")).toHaveClass("au-file__name");
    expect(screen.getByText("2.0 KB")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("2 files added.");
    await user.click(screen.getByRole("button", { name: "Remove policy.pdf" }));
    expect(screen.queryByText("policy.pdf")).not.toBeInTheDocument();
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onRemove.mock.calls[0]?.[0].name).toBe("policy.pdf");
  });

  it("dropping valid and invalid files validates extension and size", () => {
    const onFilesAccepted = vi.fn();
    const onFilesRejected = vi.fn();
    render(<FileDropzone accept={[".pdf", ".md"]} maxSize={1024} onFilesAccepted={onFilesAccepted} onFilesRejected={onFilesRejected} />);
    drop(screen.getByTestId("au-dropzone"), [file("ok.pdf", 500), file("catalog.xlsx", 10), file("huge.pdf", 5000)]);
    expect(onFilesAccepted.mock.calls[0]?.[0].map((f: File) => f.name)).toEqual(["ok.pdf"]);
    expect(onFilesRejected.mock.calls[0]?.[0]).toHaveLength(2);
    const alerts = screen.getAllByRole("alert");
    expect(alerts).toHaveLength(2);
    expect(alerts[0]).toHaveClass("au-field__error");
    expect(alerts[0]).toHaveTextContent("catalog.xlsx is not supported. Accepted: .pdf, .md.");
    expect(alerts[1]).toHaveTextContent("huge.pdf is 4.9 KB, over the 1.0 KB limit.");
    expect(screen.getByRole("status")).toHaveTextContent("2 files rejected.");
    expect(screen.getByTestId("au-dropzone")).toHaveClass("is-error");
  });

  it("maxFiles rejects the extra files", () => {
    const onFilesAccepted = vi.fn();
    render(<FileDropzone maxFiles={2} onFilesAccepted={onFilesAccepted} />);
    drop(screen.getByTestId("au-dropzone"), [file("a.md"), file("b.md"), file("c.md")]);
    expect(onFilesAccepted.mock.calls[0]?.[0]).toHaveLength(2);
    expect(screen.getByRole("alert")).toHaveTextContent("c.md was not added: at most 2 files.");
  });

  it("drag over toggles is-over and leaving clears it", () => {
    render(<FileDropzone />);
    const zone = screen.getByTestId("au-dropzone");
    fireEvent.dragEnter(zone);
    expect(zone).toHaveClass("is-over");
    fireEvent.dragLeave(zone);
    expect(zone).not.toHaveClass("is-over");
    fireEvent.dragEnter(zone);
    drop(zone, []);
    expect(zone).not.toHaveClass("is-over");
  });

  it("onUpload reports progress, then marks the file uploaded", async () => {
    let report: (percent: number) => void = () => undefined;
    let finish: () => void = () => undefined;
    const onUpload = vi.fn(
      (_file: File, onProgress: (percent: number) => void) =>
        new Promise<void>((resolve) => {
          report = onProgress;
          finish = resolve;
        }),
    );
    render(<FileDropzone onUpload={onUpload} />);
    await act(async () => drop(screen.getByTestId("au-dropzone"), [file("policy.pdf", 2048)]));
    expect(onUpload).toHaveBeenCalledTimes(1);
    const bar = screen.getByRole("progressbar", { name: "Uploading policy.pdf" });
    expect(bar).toHaveAttribute("aria-valuenow", "0");
    act(() => report(64));
    expect(screen.getByRole("progressbar", { name: "Uploading policy.pdf" })).toHaveAttribute("aria-valuenow", "64");
    await act(async () => finish());
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.getByText(/Uploaded/)).toBeInTheDocument();
  });

  it("a failed upload shows the error and keeps the file listed", async () => {
    const onUpload = vi.fn().mockRejectedValue(new Error("Server said no."));
    render(<FileDropzone onUpload={onUpload} />);
    await act(async () => drop(screen.getByTestId("au-dropzone"), [file("a.md")]));
    expect(screen.getByRole("alert")).toHaveTextContent("Server said no.");
    expect(screen.getByText("a.md")).toBeInTheDocument();
  });

  it("shows external progress by file name", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<FileDropzone progress={{}} />);
    await user.upload(document.querySelector("input[type=file]") as HTMLInputElement, file("a.md"));
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    rerender(<FileDropzone progress={{ "a.md": 40 }} />);
    expect(screen.getByRole("progressbar", { name: "Uploading a.md" })).toHaveAttribute("aria-valuenow", "40");
  });

  it("without multiple, a new selection replaces the previous file", async () => {
    const user = userEvent.setup();
    render(<FileDropzone multiple={false} />);
    const input = document.querySelector("input[type=file]") as HTMLInputElement;
    await user.upload(input, file("one.md"));
    await user.upload(input, file("two.md"));
    expect(screen.queryByText("one.md")).not.toBeInTheDocument();
    expect(screen.getByText("two.md")).toBeInTheDocument();
  });

  it("disabled ignores drops and disables the button", () => {
    const onFilesAccepted = vi.fn();
    render(<FileDropzone disabled onFilesAccepted={onFilesAccepted} />);
    expect(screen.getByRole("button", { name: "Choose files" })).toBeDisabled();
    drop(screen.getByTestId("au-dropzone"), [file("a.md")]);
    expect(onFilesAccepted).not.toHaveBeenCalled();
  });
});
