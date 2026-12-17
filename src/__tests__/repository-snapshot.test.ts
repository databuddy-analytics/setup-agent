import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { detectFramework } from "../databuddy-setup.js";
import { readSource, sourceFiles } from "../repository-snapshot.js";

const roots: string[] = [];

afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

describe("static website snapshots", () => {
  it.each(["html", "htm"])("includes .%s pages while honoring source exclusions", (extension) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "databuddy-static-snapshot-"));
    roots.push(root);
    const repository = path.join(root, "site");
    const gitDir = path.join(root, "index");
    const page = `index.${extension}`;
    const source = "<html><body><button>Sign up</button></body></html>\n";
    fs.mkdirSync(repository);
    fs.mkdirSync(path.join(repository, "tests"));
    fs.mkdirSync(path.join(repository, "dist"));
    fs.writeFileSync(path.join(repository, page), source);
    fs.writeFileSync(path.join(repository, "tests", `fixture.${extension}`), source);
    fs.writeFileSync(path.join(repository, "dist", `generated.${extension}`), source);
    fs.writeFileSync(path.join(repository, `ignored.${extension}`), source);
    fs.writeFileSync(path.join(repository, ".gitignore"), `ignored.${extension}\n`);
    execFileSync("git", ["init", "--bare", "--quiet", "--template=", gitDir]);

    const files = sourceFiles(repository, gitDir);
    expect(files).toEqual([page]);
    const contents = readSource(repository, files);
    expect(contents.get(page)).toBe(source);
    expect(detectFramework(contents)).toBe("static");
  });
});
