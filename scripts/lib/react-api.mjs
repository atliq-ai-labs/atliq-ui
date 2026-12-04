// Extracts the public API of @atliq/ui (exports, props, signatures) with the TypeScript compiler API,
// so the README tables are generated from the real types and cannot drift.
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const pkgDir = join(root, "src", "react");
const SRC_MARK = `${join("src", "react", "src").replace(/\\/g, "/")}/`;

function createProgram() {
  const configPath = join(pkgDir, "tsconfig.json");
  const config = ts.readConfigFile(configPath, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, pkgDir);
  return ts.createProgram({ rootNames: [join(pkgDir, "src", "index.ts")], options: { ...parsed.options, noEmit: true } });
}

const FLAGS = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope | ts.TypeFormatFlags.WriteArrowStyleSignature;

function isOurs(symbol) {
  return (symbol.declarations ?? []).some((d) => d.getSourceFile().fileName.replace(/\\/g, "/").includes(SRC_MARK));
}

function docOf(symbol, checker) {
  return ts.displayPartsToString(symbol.getDocumentationComment(checker)).replace(/\s+/g, " ").trim();
}

function propsOf(type, checker, node) {
  const out = [];
  const seen = new Set();
  const collect = (t) => {
    for (const prop of checker.getPropertiesOfType(t)) {
      if (seen.has(prop.name) || !isOurs(prop)) continue;
      seen.add(prop.name);
      const propType = checker.getTypeOfSymbolAtLocation(prop, node);
      let typeText = checker.typeToString(propType, undefined, FLAGS).replace(/\s+/g, " ");
      // IconName is derived from a const tuple, so TypeScript prints it expanded: keep the alias name.
      typeText = typeText.replace(/"arrow" \| "arrow-left" \| "arrow-up"(?: \| "[a-z-]+")+/g, "IconName");
      out.push({
        name: prop.name,
        optional: (prop.flags & ts.SymbolFlags.Optional) !== 0,
        type: typeText,
        doc: docOf(prop, checker),
      });
    }
  };
  if (type.isUnion()) {
    // Discriminated unions: show the union of the members' own props once.
    for (const member of type.types) collect(member);
  } else {
    collect(type);
  }
  return out;
}

/** Returns [{ name, kind: "component" | "hook" | "function" | "constant", props?, signature?, doc, type? }] in index.ts order. */
export function extractApi() {
  const program = createProgram();
  const checker = program.getTypeChecker();
  const entry = program.getSourceFile(join(pkgDir, "src", "index.ts"));
  if (!entry) throw new Error("src/react/src/index.ts not found");
  const moduleSymbol = checker.getSymbolAtLocation(entry);
  const result = [];
  for (const exported of checker.getExportsOfModule(moduleSymbol)) {
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    const isValue = (symbol.flags & ts.SymbolFlags.Value) !== 0;
    if (!isValue) continue;
    const decl = symbol.valueDeclaration ?? symbol.declarations?.[0];
    if (!decl) continue;
    const type = checker.getTypeOfSymbolAtLocation(symbol, decl);
    const sigs = type.getCallSignatures();
    const name = exported.name;
    const doc = docOf(symbol, checker);
    if (sigs.length > 0) {
      const sig = sigs[0];
      if (/^use[A-Z]/.test(name)) {
        result.push({ name, kind: "hook", signature: `${name}${checker.signatureToString(sig, undefined, FLAGS).replace(/\s+/g, " ")}`, doc });
      } else if (/^[A-Z]/.test(name)) {
        const param = sig.parameters[0];
        const props = param ? propsOf(checker.getTypeOfSymbolAtLocation(param, decl), checker, decl) : [];
        result.push({ name, kind: "component", props, doc });
      } else {
        result.push({ name, kind: "function", signature: `${name}${checker.signatureToString(sig, undefined, FLAGS).replace(/\s+/g, " ")}`, doc });
      }
    } else {
      result.push({ name, kind: "constant", type: checker.typeToString(type, undefined, FLAGS).replace(/\s+/g, " ").slice(0, 160), doc });
    }
  }
  return { api: result, root: relative(root, pkgDir) };
}

/** Shapes of exported types: object types list their members, unions and aliases show their definition. */
export function extractTypeShapes(names) {
  const program = createProgram();
  const checker = program.getTypeChecker();
  const entry = program.getSourceFile(join(pkgDir, "src", "index.ts"));
  const moduleSymbol = checker.getSymbolAtLocation(entry);
  const exports = new Map(checker.getExportsOfModule(moduleSymbol).map((s) => [s.name, s]));
  const out = [];
  for (const name of names) {
    const exported = exports.get(name);
    if (!exported) throw new Error(`Type ${name} is not exported from src/index.ts`);
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    const type = checker.getDeclaredTypeOfSymbol(symbol);
    const decl = symbol.declarations?.[0];
    const doc = docOf(symbol, checker);
    const isObject = !type.isUnion() && checker.getPropertiesOfType(type).some((p) => isOurs(p));
    if (isObject) {
      out.push({ name, doc, members: propsOf(type, checker, decl) });
    } else {
      out.push({ name, doc, definition: checker.typeToString(type, undefined, FLAGS | ts.TypeFormatFlags.InTypeAlias).replace(/\s+/g, " ") });
    }
  }
  return out;
}

/** Exported type names (for the "types" line of the README). */
export function extractTypeNames() {
  const program = createProgram();
  const checker = program.getTypeChecker();
  const entry = program.getSourceFile(join(pkgDir, "src", "index.ts"));
  const moduleSymbol = checker.getSymbolAtLocation(entry);
  return checker
    .getExportsOfModule(moduleSymbol)
    .filter((s) => {
      const target = s.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(s) : s;
      return (target.flags & ts.SymbolFlags.Value) === 0;
    })
    .map((s) => s.name)
    .sort();
}
