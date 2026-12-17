import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const outputJson = path.join(root, "docs", "test-inventory.json");

const discovery = spawnSync(
  process.execPath,
  [path.join(root, "node_modules", "@playwright", "test", "cli.js"), "test", "--list", "--reporter=json"],
  { cwd: root, encoding: "utf8", maxBuffer: 50 * 1024 * 1024 },
);

if (discovery.status !== 0) {
  throw new Error(`Playwright discovery failed (${discovery.status}): ${discovery.stderr || discovery.stdout || "No process output"}`);
}

const jsonStart = discovery.stdout.indexOf("{");
const report = JSON.parse(discovery.stdout.slice(jsonStart));

const rows = [];
const specs = [];
const sourceCache = new Map();

function walkSuite(suite) {
  for (const spec of suite.specs ?? []) {
    specs.push(spec);
    const sourceFile = normalizeSourceFile(spec.file);
    const source = readSpec(sourceFile).replaceAll("\r\n", "\n");
    for (const test of spec.tests ?? []) {
      const role = inferRole(sourceFile, spec.title, test.projectName, source);
      const documentedObjective = readDocField(source, spec.line, "Objective");
      const objective = documentedObjective &&
        !/current scenario value|behavior described by this test title|scenario stated in the test title/i.test(documentedObjective)
        ? documentedObjective
        : objectiveFromTitle(spec.title);
      const documentedExpected = readDocField(source, spec.line, "Expected Result");
      const expectedResult = documentedExpected &&
        !/current scenario value|test assertions pass and the observed behavior matches|behavior stated by this scenario matches its explicit UI\/API assertions/i.test(documentedExpected)
        ? documentedExpected
        : expectedFromTitle(spec.title, inferPrimaryCategory(test.projectName, spec.file, spec.tags ?? []));
      rows.push({
        id: inferId(spec.title, source, spec.line),
        title: spec.title,
        module: inferModule(sourceFile),
        submodule: inferSubmodule(sourceFile),
        role,
        sourceFile,
        project: test.projectName,
        category: inferCategory(spec.title, spec.file),
        primaryCategory: inferPrimaryCategory(test.projectName, spec.file, spec.tags ?? []),
        executionContext: inferExecutionContext(test.projectName, role),
        objective,
        expectedResult,
        testedEndpoints: extractEndpoints(source),
        tags: spec.tags ?? [],
        parameterized: isParameterized(source, spec.title),
        skipCondition: inferSkip(source),
        knownDefect: documentedDefectForScenario(
          readDocField(source, spec.line, "Known Defect"),
          spec.title,
          sourceFile,
        ) ?? inferDefect(spec.title, sourceFile),
        status: "Discovered; runtime verification pending",
        line: spec.line,
        stableScenarioId: `${sourceFile}#${spec.line}:${spec.title}`,
      });
    }
  }
  for (const child of suite.suites ?? []) walkSuite(child);
}

for (const suite of report.suites ?? []) walkSuite(suite);

function normalizeSourceFile(file) {
  const normalized = file.replaceAll("\\", "/").replace(/^\.?\//, "");
  return normalized.startsWith("tests/") ? normalized : `tests/${normalized}`;
}

function readSpec(file) {
  if (!sourceCache.has(file)) {
    sourceCache.set(file, fs.readFileSync(path.join(root, file), "utf8"));
  }
  return sourceCache.get(file);
}

function inferId(title, source, line) {
  const match = title.match(/\b(?:[A-Z][A-Z0-9]*-){1,}[A-Z0-9]+-\d+(?:-\d+)?\b|\b[A-Z]{2,6}-[A-Z0-9]+-\d+\b|\b[A-Z]{2,6}-\d+(?:-\d+)?\b/);
  if (match) return match[0];
  const documentedId = readDocField(source, line, "Test ID").match(/\b(?:[A-Z][A-Z0-9]*-){1,}[A-Z0-9]+-\d+(?:-\d+)?\b|\b[A-Z]{2,6}-[A-Z0-9]+-\d+\b|\b[A-Z]{2,6}-\d+(?:-\d+)?\b/);
  if (documentedId) return documentedId[0];

  const objectPattern = /\{[^{}]*?\b(?:id|testId|scenarioId)\s*:\s*["'`]([^"'`]+)["'`][^{}]*\}/gs;
  for (const objectMatch of source.matchAll(objectPattern)) {
    const block = objectMatch[0];
    const values = [...block.matchAll(/\b(?:scenario|name|title|description)\s*:\s*["'`]([^"'`]+)["'`]/g)]
      .map((value) => value[1]);
    if (values.some((value) => title.includes(value))) return objectMatch[1];
  }
  return "Not assigned";
}

function inferModule(file) {
  const parts = file.split("/");
  if (parts[0] === "tests") parts.shift();
  const segment = parts[0] === "diagnostics" ? parts[1] : parts[0] ?? "Framework";
  if (segment === "smoke" && parts[1] === "example.spec.ts") return "Framework Examples";
  const map = {
    assets: "Assets",
    auth: "Authentication",
    dashboard: "Dashboard",
    customers: "Customers",
    orders: "Orders",
    products: "Products",
    rbac: "RBAC",
    "rental-rates": "Rental Rates",
    reports: "Reports",
    returns: "Returns",
    roles: "Roles",
    setup: "Authentication Setup",
    smoke: "Smoke",
    trucks: "Trucks",
    users: "Users",
    vendors: "Vendors",
    warehouses: "Warehouses",
  };
  return map[segment] ?? segment;
}

function inferSubmodule(file) {
  const parts = file.replaceAll("\\", "/").split("/");
  const assetsIndex = parts.indexOf("assets");
  if (assetsIndex >= 0) {
    const directory = parts[assetsIndex + 1];
    return directory && !directory.endsWith(".spec.ts")
      ? titleCase(directory)
      : "General";
  }
  const moduleParts = parts[0] === "tests" ? parts.slice(1) : parts;
  const submoduleIndex = moduleParts[0] === "diagnostics" ? 1 : 1;
  if (
    moduleParts[submoduleIndex] &&
    !moduleParts[submoduleIndex].endsWith(".ts")
  ) {
    return titleCase(moduleParts[submoduleIndex]);
  }
  return "General";
}

function titleCase(value) {
  return value.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function inferRole(file, title, project, source = "") {
  if (/^(?:authenticated-)?admin(?:-setup)?$/.test(project)) return "Admin";
  if (/^(?:authenticated-)?superadmin(?:-setup)?$/.test(project)) return "SuperAdmin";
  if (/^(?:authenticated-)?branch-manager(?:-setup)?$/.test(project)) return "Branch Manager";
  if (/^(?:authenticated-)?driver(?:-setup)?$/.test(project)) return "Driver";
  if (project === "super-admin-setup") return "SuperAdmin";
  if (project === "authenticated-single-cylinder" || project === "authenticated-pallet" ||
      project === "authenticated-bulk-upload") return "Admin";
  if (/SuperAdmin/i.test(title)) return "SuperAdmin";
  if (/Branch Manager/i.test(title) || /branch-manager/i.test(file)) return "Branch Manager";
  if (/Driver/i.test(title) || /driver/i.test(file)) return "Driver";
  if (/Admin/i.test(title) || /\.authenticated\.spec\.ts$/.test(file) || /admin-/.test(file)) return "Admin";
  const roleMatch = source.match(/(?:authRole\s*:\s*["'`](admin|super.?admin|branch.?manager|driver)["'`]|authStates\[\s*["'`](Admin|SuperAdmin|Branch Manager|Driver)["'`]\s*\])/i);
  const configuredRole = roleMatch?.[1] ?? roleMatch?.[2];
  if (configuredRole) {
    const normalizedRole = configuredRole.toLowerCase().replace(/[\s_-]/g, "");
    if (normalizedRole === "superadmin") return "SuperAdmin";
    if (normalizedRole === "branchmanager") return "Branch Manager";
    if (normalizedRole === "driver") return "Driver";
    return "Admin";
  }
  if (project === "diagnostics") return "Admin";
  if (project === "authenticated-admin" || project === "authenticated-single-cylinder" ||
      project === "authenticated-pallet" || project === "authenticated-bulk-upload") return "Admin";
  if (/authentication|auth\/login|smoke/i.test(file)) return "No authentication required";
  return "Role not specified";
}

function inferExecutionContext(project, role) {
  if (project.endsWith("-setup")) return "Authentication setup";
  if (project === "authentication") return "Unauthenticated login";
  if (project === "diagnostics") return `Authenticated diagnostic (${role})`;
  if (role === "No authentication required") return "Unauthenticated";
  if (project === "framework-examples") return "Framework example";
  return `Authenticated (${role})`;
}

function readDocField(source, line, field) {
  const lineStart = source.split(/\r?\n/).slice(0, Math.max(line - 1, 0)).join("\n").length +
    (line > 1 ? 1 : 0);
  const before = source.slice(0, lineStart);
  const commentEnd = before.lastIndexOf("*/");
  if (commentEnd < 0) return "";
  const commentStart = before.lastIndexOf("/**", commentEnd);
  if (commentStart < 0 || before.slice(commentEnd + 2).trim()) return "";
  const comment = before.slice(commentStart, commentEnd);
  const match = comment.match(new RegExp(`\\*\\s*${field}:\\s*(.+)`));
  return match?.[1]?.trim() ?? "";
}

function objectiveFromTitle(title) {
  const cleaned = title
    .replace(/\$\{([^}]+)\}/g, "the current scenario value")
    .replace(/^(?:Admin|SuperAdmin|Branch Manager|Driver)\s*[-:]\s*/i, "")
    .replace(/\b[A-Z]{2,6}(?:-[A-Z0-9]+)+-\d+(?:-\d+)?\s*[-:]\s*/g, "")
    .trim();
  return `Exercise the scenario stated in the test title: ${cleaned || title}.`;
}

function expectedFromTitle(title, primaryCategory) {
  const cleaned = title
    .replace(/\$\{([^}]+)\}/g, "the current scenario value")
    .replace(/^(?:Admin|SuperAdmin|Branch Manager|Driver)\s*[-:]\s*/i, "")
    .trim();
  if (primaryCategory === "Diagnostic") {
    return "Read-only observations and explicit readiness/data-safety assertions are recorded; inspection alone does not establish broader functional correctness.";
  }
  if (primaryCategory === "Authentication setup") {
    return "The role's authentication assertions succeed and the local storage state is saved; credentials are not embedded in source.";
  }
  if (primaryCategory === "Authentication") {
    return `The login behavior for "${cleaned}" matches the assertions in the test.`;
  }
  if (/payload/i.test(cleaned)) {
    return "The captured request payload matches the asserted contract; intercepted mutation requests are not persisted.";
  }
  if (/cannot access|restricted|denied|permission/i.test(cleaned)) {
    return "The role's asserted access or denial matches this scenario; sidebar visibility alone is not treated as API authorization.";
  }
  if (/invalid|reject|missing|empty|unsupported/i.test(cleaned)) {
    return "The validation or rejection behavior asserted for this input is observed; any intercepted mutation is not persisted.";
  }
  return `The UI/API behavior asserted for "${cleaned}" matches the scenario's stated expectation.`;
}

function extractEndpoints(source) {
  const endpoints = new Set();
  for (const match of source.matchAll(/\/api\/(?:proxy\/)?[A-Za-z0-9_$./{}?&=:-]+/g)) {
    const endpoint = match[0].replace(/[.,;:]+$/, "");
    endpoints.add(endpoint);
  }
  return [...endpoints].sort();
}

function isParameterized(source, title) {
  return title.includes("scenario") ||
    /\$\{(?:scenario|roleCase|user|authRole)\./i.test(source) ||
    /for\s*\(\s*const\s+\w+\s+of\s+\w*(?:Cases|Scenarios|roles)\s*\)/i.test(source);
}

function inferCategory(title, file) {
  const values = [];
  if (/inspect|discover|investigate/i.test(title) || /-inspect-|-discover-|investigate/i.test(file)) values.push("Diagnostic or inspection");
  if (/reject|invalid|negative|missing|empty|unsupported|denied|cannot|should not/i.test(title)) values.push("Negative");
  if (/boundary|maximum|minimum|limit|pagination/i.test(title)) values.push("Boundary");
  if (/payload|api|synchronization/i.test(title)) values.push("API");
  if (values.length === 0) values.push(/search|filter|table|list|navigation|form|dropdown/i.test(title) ? "UI" : "Functional");
  return [...new Set(values)].join(", ");
}

function inferPrimaryCategory(project, file, tags) {
  if (project === "diagnostics") return "Diagnostic";
  if (project.endsWith("-setup")) return "Authentication setup";
  if (project === "authentication") return "Authentication";
  if (project === "framework-examples") return "Framework example";
  const normalizedFile = file.replaceAll("\\", "/").replace(/^tests\//, "");
  if (tags.some((tag) => tag.replace(/^@/, "") === "smoke") || /^smoke\//.test(normalizedFile)) {
    return "Smoke";
  }
  return "Functional";
}

function inferSkip(source, line) {
  const lines = source.split("\n");
  const start = Math.max(line - 1, 0);
  let end = lines.length;
  for (let index = start + 1; index < lines.length; index++) {
    if (/^\s*test(?:\.(?:only|skip|fail|fixme))?\s*\(\s*(?:["'`]|[A-Za-z_$][\w$]*\.(?:title|name)\b)/.test(lines[index])) {
      end = index;
      break;
    }
  }
  const testBody = lines.slice(start, end).join("\n");
  const reasons = [...testBody.matchAll(/test\.skip\((?:[^,]|\n)*,\s*["'`]([^"'`]+)["'`]/g)]
    .map((match) => match[1].trim());
  return reasons.length ? [...new Set(reasons)].join("; ") : "None found";
}

function inferDefect(title, file) {
  const text = `${title} ${file}`.toLowerCase();
  if (/single-cylinder/.test(text) && /stale.*date|untouched.*date/.test(text)) return "ASSET-BUG-001";
  if (/assets\/(?:templates|single-cylinder\/template-integration|pallet\/template-integration)/.test(text) && /incorrect.*(?:pallet.*)?template.*label|template.*label/.test(text)) return "ASSET-BUG-002";
  if (/assets\/pallet\/template-integration/.test(text) && /back navigation|state preservation/.test(text)) return "ASSET-BUG-003";
  if (/bulk-upload/.test(text) && /\bBU-RV-0[6-9]\b/i.test(title)) return "ASSET-BUG-004";
  if (/AL-ED-(?:13|15)/.test(text)) return "ASSET-BUG-005";
  if (/assets\/classification/.test(text) && /negative.*weight/.test(text)) return "ASSET-BUG-006";
  if (/returns\//.test(text) && /invalid.*search/.test(text)) return "RET-BUG-001";
  if (/reports\//.test(text) && /reset filters|search input/.test(text)) return "REP-BUG-001";
  return "None identified";
}

function documentedDefectForScenario(comment, title, file) {
  const defect = comment.match(/\b(?:ASSET-BUG-\d{3}|RET-BUG-\d{3}|REP-BUG-\d{3})\b/)?.[0];
  if (!defect) return null;
  const text = `${title} ${file}`.toLowerCase();
  const applicable = {
    "ASSET-BUG-001": /single-cylinder/.test(text) && /stale.*date|untouched.*date/.test(text),
    "ASSET-BUG-002": /assets\/(?:templates|single-cylinder\/template-integration|pallet\/template-integration)/.test(text) && /template.*(?:label|name)/.test(text),
    "ASSET-BUG-003": /assets\/pallet\/template-integration/.test(text) && /back navigation|state preservation/.test(text),
    "ASSET-BUG-004": /bulk-upload/.test(text) && /\bBU-RV-0[6-9]\b/i.test(title),
    "ASSET-BUG-005": /\bAL-ED-(?:13|15)\b/i.test(title),
    "ASSET-BUG-006": /assets\/classification/.test(text) && /negative.*weight/.test(text),
    "RET-BUG-001": /returns\//.test(text) && /invalid.*search/.test(text),
    "REP-BUG-001": /reports\//.test(text) && /reset filters|search input/.test(text),
  };
  return applicable[defect] ? defect : null;
}

const uniqueScenarios = new Map();
for (const row of rows) uniqueScenarios.set(`${row.sourceFile}|${row.title}`, row);

const physicalSpecs = [];
function walkPhysical(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) walkPhysical(absolute);
    else if (entry.name.endsWith(".spec.ts")) {
      physicalSpecs.push(normalizeSourceFile(path.relative(path.join(root, "tests"), absolute)));
    }
  }
}
walkPhysical(path.join(root, "tests"));

const discoveredFiles = new Set(rows.map((row) => row.sourceFile));
const undiscovered = physicalSpecs.filter((file) => !discoveredFiles.has(file)).sort();
const projectOverlap = rows.length - uniqueScenarios.size;
const roleCounts = Object.fromEntries(countBy("role"));
const moduleCounts = Object.fromEntries(countBy("module"));
const primaryCategoryCounts = Object.fromEntries(countBy("primaryCategory"));

fs.mkdirSync(path.dirname(outputJson), { recursive: true });
const uniqueScenarioCount = uniqueScenarios.size;
fs.writeFileSync(outputJson, JSON.stringify({
  baseline: {
    discoveredExecutions: rows.length,
    uniqueSourceFileTitleScenarios: uniqueScenarioCount,
    projectOverlapExecutions: projectOverlap,
    primaryCategoryCounts,
    smokeExecutions: primaryCategoryCounts.Smoke ?? 0,
    functionalExecutions: primaryCategoryCounts.Functional ?? 0,
    diagnosticExecutions: primaryCategoryCounts.Diagnostic ?? 0,
    authenticationExecutions: primaryCategoryCounts.Authentication ?? 0,
    authenticationSetupExecutions: primaryCategoryCounts["Authentication setup"] ?? 0,
    frameworkExampleExecutions: primaryCategoryCounts["Framework example"] ?? 0,
    roleAssignmentCounts: roleCounts,
    moduleExecutionCounts: moduleCounts,
    physicalSpecFiles: physicalSpecs.length,
    uniqueDiscoveredSourceFiles: discoveredFiles.size,
  },
  undiscoveredSpecs: undiscovered,
  rows,
}, null, 2));

function escapeCell(value) {
  return String(value ?? "").replaceAll("|", "\\|").replaceAll("\n", " ");
}

const inventoryHeader = [
  "| Test ID | Module | Submodule | Role | Execution Context | Scenario | Objective | Expected Result | Scenario Category | Primary Category | Source File | Playwright Project | Execution Status | Conditional Skip | Known Defect Reference | Tested API Endpoints | Tags |",
  "|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|",
];
const inventoryLines = rows.map((row) =>
  `| ${escapeCell(row.id)} | ${escapeCell(row.module)} | ${escapeCell(row.submodule)} | ${escapeCell(row.role)} | ${escapeCell(row.executionContext)} | ${escapeCell(row.title)}${row.parameterized ? " (parameterized case)" : ""} | ${escapeCell(row.objective)} | ${escapeCell(row.expectedResult)} | ${escapeCell(row.category)} | ${escapeCell(row.primaryCategory)} | ${escapeCell(row.sourceFile)} | ${escapeCell(row.project)} | ${escapeCell(row.status)} | ${escapeCell(row.skipCondition)} | ${escapeCell(row.knownDefect)} | ${escapeCell(row.testedEndpoints.join(", ")) || "Not identified statically"} | ${escapeCell(row.tags.join(", ")) || "None"} |`,
);

const undiscoveredText = undiscovered.length
  ? undiscovered.map((file) => `- \`${file}\`: No Playwright test or setup declaration matched a configured project in the ${rows.length}-execution discovery.`).join("\n")
  : "- None.";

const inventory = `# Master Test Inventory\n\n` +
  `This inventory is generated from \`npx playwright test --list --reporter=json\`.\n\n` +
  `## Baseline\n\n` +
  `- Project executions: **${rows.length}**\n` +
  `- Unique source-file/title scenarios: **${uniqueScenarioCount}**\n` +
  `- Additional project executions for a repeated source-file/title pair: **${projectOverlap}**\n` +
  `- Mutually exclusive primary execution categories:\n` +
  `${Object.entries(primaryCategoryCounts).map(([category, count]) => `  - ${category}: ${count}`).join("\n")}\n` +
  `- The categories above are mutually exclusive; smoke is separate from other functional executions.\n` +
  `- Role counts below count execution assignments, not deduplicated scenarios.\n` +
  `${Object.entries(roleCounts).map(([role, count]) => `  - ${role}: ${count}`).join("\n")}\n` +
  `- Module totals below count executions; all rows are assigned to exactly one inferred module.\n` +
  `${Object.entries(moduleCounts).map(([module, count]) => `  - ${module}: ${count}`).join("\n")}\n` +
  `- Physical spec files: **${physicalSpecs.length}**\n` +
  `- Source files discovered: **${discoveredFiles.size}**\n\n` +
  `Unique scenarios use the source-file/title pair as their key; project executions remain separate inventory rows. The earlier reported 554 unique-scenario figure was not reproducible from Playwright discovery output. Current discovery contains ${uniqueScenarioCount} unique source-file/title pairs among ${rows.length} project executions. Project overlap is counted only when a source-file/title pair appears in multiple projects.\n\n` +
  `## Undiscovered Physical Spec Files\n\n${undiscoveredText}\n\n` +
  `## Complete Inventory\n\n${inventoryHeader.concat(inventoryLines).join("\n")}\n`;

fs.writeFileSync(path.join(root, "docs", "TEST_INVENTORY.md"), inventory);

function countBy(field) {
  const result = {};
  for (const row of rows) result[row[field]] = (result[row[field]] ?? 0) + 1;
  return Object.entries(result).sort((a, b) => b[1] - a[1]);
}

function roleFileName(role) {
  if (role === "SuperAdmin") return "SUPERADMIN.md";
  if (role === "Branch Manager") return "BRANCH_MANAGER.md";
  if (role === "Driver") return "DRIVER.md";
  if (role === "Admin") return "ADMIN.md";
  return null;
}

const GENERATED_START = "<!-- BEGIN GENERATED INVENTORY -->";
const GENERATED_END = "<!-- END GENERATED INVENTORY -->";

function writeGeneratedDocument(file, content, legacyPatterns = []) {
  const existing = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  const start = content.indexOf(GENERATED_START);
  const end = content.indexOf(GENERATED_END);
  const generated = content.slice(start, end + GENERATED_END.length);
  const existingStart = existing.indexOf(GENERATED_START);
  const existingEnd = existing.indexOf(GENERATED_END);
  if (existingStart >= 0 && existingEnd >= existingStart) {
    const prefix = existing.slice(0, existingStart)
      .replace(/\r?\n## Known Defects and Limitations\r?\n[\s\S]*$/g, "")
      .replace(/\n## Roles Covered\n\nGenerated from the current Playwright project and scenario-role assignments in the inventory below\.\n\n/g, "\n")
      .replace(/\n## Execution\n[\s\S]*?Runtime verification after restructuring is pending; discovery does not mean tests passed\.\s*$/, "\n");
    fs.writeFileSync(file, `${prefix}${generated}${existing.slice(existingEnd + GENERATED_END.length)}`);
  } else if (existing && !legacyPatterns.some((pattern) => pattern.test(existing))) {
    fs.writeFileSync(file, `${existing.trimEnd()}\n\n${generated}\n`);
  } else {
    fs.writeFileSync(file, content);
  }
}

function tableRows(items, columns) {
  return [
    `| ${columns.join(" | ")} |`,
    `|${columns.map(() => "---").join("|")}|`,
    ...items.map((row) => `| ${row.map(escapeCell).join(" | ")} |`),
  ].join("\n");
}

function scenarioCells(row) {
  return [
    row.id,
    row.title + (row.parameterized ? " (parameterized case)" : ""),
    row.objective,
    row.expectedResult,
    row.role,
    row.executionContext,
    row.sourceFile,
    row.primaryCategory,
    row.status,
    row.skipCondition,
    row.knownDefect,
    row.tags.join(", ") || "None",
  ];
}

function renderScenarioTable(items) {
  return tableRows(items.map(scenarioCells), [
    "Test ID", "Scenario", "Objective", "Expected Result", "Role",
    "Execution Context", "Source File", "Primary Category", "Execution Status",
    "Conditional Skip", "Known Defect Reference", "Tags",
  ]);
}

function generatedRegion(body) {
  return `${GENERATED_START}\n${body.trim()}\n${GENERATED_END}`;
}

function roleDocument(role) {
  const roleRows = rows.filter((row) => row.role === role);
  const groups = new Map();
  for (const row of roleRows) {
    if (!groups.has(row.module)) groups.set(row.module, []);
    groups.get(row.module).push(row);
  }
  const sections = [...groups].sort(([a], [b]) => a.localeCompare(b))
    .map(([module, moduleRows]) => `\n## ${module}\n\n${renderScenarioTable(moduleRows)}`)
    .join("\n");
  return `# ${role} Test Scenarios\n\nRole assignment is derived from Playwright project configuration and scenario titles. Discovery indicates scheduled executions, not passing runtime results.\n\n<!-- BEGIN GENERATED INVENTORY -->\n## Generated Scenario Inventory\n\n- Discovered executions for this role: **${roleRows.length}**\n- Runtime verification: **Pending**\n${sections}\n<!-- END GENERATED INVENTORY -->\n`;
}

fs.mkdirSync(path.join(root, "docs", "roles"), { recursive: true });
for (const role of ["Admin", "SuperAdmin", "Branch Manager", "Driver"]) {
  const legacy = [/This document is generated from Playwright discovery metadata/];
  writeGeneratedDocument(path.join(root, "docs", "roles", roleFileName(role)), roleDocument(role), legacy);
}

const noRoleRows = rows.filter((row) => row.role !== "Admin" && row.role !== "SuperAdmin" &&
  row.role !== "Branch Manager" && row.role !== "Driver");
const roleOverviewRows = [
  ...["Admin", "SuperAdmin", "Branch Manager", "Driver"].map((role) => [
    role,
    rows.filter((row) => row.role === role).length,
    `[${roleFileName(role)}](./${roleFileName(role)})`,
  ]),
  ["No application role / framework", noRoleRows.length, "Included below"],
];
const roleOverviewBody = `## Discovered Execution Counts\n\n${tableRows(roleOverviewRows, ["Execution role", "Discovered executions", "Documentation"])}\n\n## No Application Role, Authentication, and Framework Scenarios\n\nThese rows are kept separate from role authorization claims. Authentication tests include unauthenticated login behavior; setup rows create local saved authentication state; framework examples are not product verification.\n\n${renderScenarioTable(noRoleRows)}\n\n## Counting and Evidence\n\n- Each row is a Playwright project execution; project duplication would be counted separately.\n- Authenticated assignment comes from configured projects and explicit role-specific scenario data.\n- Sidebar visibility or navigation observations do not establish CRUD/API authorization. See [RBAC matrix](../RBAC_MATRIX.md).\n- Discovery is not runtime verification.`;
const roleOverview = `# Role Documentation\n\nThis index links execution-role inventories and separates authentication/setup/framework cases from role-specific application checks.\n\n${generatedRegion(roleOverviewBody)}\n`;
writeGeneratedDocument(
  path.join(root, "docs", "roles", "README.md"),
  roleOverview,
  [/^# Role Documentation/m],
);

const moduleProfiles = {
  "Asset List": ["Asset records, search, filters, pagination, export, details and edit flows.", "The tests use network interception and mutation guards; intercepted updates are assertions, not persisted changes.", "npx playwright test tests/assets/asset-list --headed --workers=1", "ASSET-BUG-005"],
  "Bulk Upload": ["Bulk preview, row validation, templates and upload-form behavior.", "Keep the exact preview request exception and block persistent creation/update requests.", "npx playwright test --project=authenticated-bulk-upload --headed --workers=1", "ASSET-BUG-004"],
  Classification: ["Asset classification and validation behavior.", "Do not persist asset changes; retain mutation protection.", "npx playwright test tests/assets/classification --headed --workers=1", "ASSET-BUG-006"],
  Pallet: ["Pallet creation form, validation and template integration.", "Creation and update payloads are intercepted; no persistent Pallet is created.", "npx playwright test --project=authenticated-pallet --headed --workers=1", "ASSET-BUG-002, ASSET-BUG-003"],
  "Single Cylinder": ["Single Cylinder creation, validation and template behavior.", "Creation/update payloads remain intercepted; retain configured skip conditions and do not persist a Cylinder.", "npm run test:assets:cylinder -- --headed --workers=1", "ASSET-BUG-001, ASSET-BUG-002"],
  Specifications: ["Asset specification list and validation.", "Read-only verification unless a request is explicitly intercepted; no persistent mutations.", "npx playwright test tests/assets/specifications --headed --workers=1", "None specifically mapped"],
  Templates: ["Asset template list, details, form validation and template integration.", "Write requests are protected or intercepted; no persistent template changes.", "npx playwright test tests/assets/templates --headed --workers=1", "ASSET-BUG-002, ASSET-BUG-003"],
};

const moduleProfilesByName = {
  Dashboard: ["Role-specific dashboard summaries and read-only observations.", "Dashboard scenarios are inspection-focused unless their assertions explicitly exercise application behavior; no persistent mutations.", "npm run test:dashboard -- --headed --workers=1", "None specifically mapped"],
  Assets: ["Asset management, list and export, classification, templates, Bulk Upload, Pallet and Single Cylinder workflows.", "Network mutation protection remains enabled. Intercepted requests and payload assertions do not represent successful persistent changes. Keep the narrowly permitted Bulk Upload preview request.", "npm run test:assets -- --headed --workers=1", "ASSET-BUG-001 through ASSET-BUG-006"],
  Orders: ["Order list and order workflow behavior.", "Preserve mutation protection; no persistent business changes are intended.", "npx playwright test tests/orders --headed --workers=1", "None specifically mapped"],
  Returns: ["Return workflows and related list/search behavior.", "Preserve read-only/mutation-interception controls; no persistent returns are intended.", "npx playwright test tests/returns --headed --workers=1", "RET-BUG-001"],
  Products: ["Product list and product behavior.", "Do not infer write permissions from navigation; preserve request protection.", "npx playwright test tests/products --headed --workers=1", "None specifically mapped"],
  Customers: ["Customer list and customer workflows.", "Preserve network mutation protection and avoid persistent customer changes.", "npx playwright test tests/customers --headed --workers=1", "None specifically mapped"],
  Vendors: ["Vendor list and vendor workflows.", "Preserve network mutation protection and avoid persistent vendor changes.", "npx playwright test tests/vendors --headed --workers=1", "None specifically mapped"],
  Trucks: ["Truck list, role access, availability and Driver truck selection.", "Preserve Driver truck availability checks and avoid persistent truck changes.", "npx playwright test tests/trucks --headed --workers=1", "None specifically mapped"],
  Warehouses: ["Warehouse list, details and address validation.", "Do not trigger warehouse synchronization; preserve request mutation protection.", "npx playwright test tests/warehouses --headed --workers=1", "None specifically mapped"],
  "Rental Rates": ["Rental Rate list, forms, validation and scheduling.", "Do not create or modify persistent rental rates; intercepted payload assertions remain non-persistent.", "npx playwright test tests/rental-rates --headed --workers=1", "None specifically mapped"],
  Users: ["User list, details, search, create and edit workflows.", "Do not create or modify persistent users; intercepted requests are not successful persisted changes.", "npx playwright test tests/users --headed --workers=1", "None specifically mapped"],
  Roles: ["Role list, creation, validation and permission matrix behavior.", "Do not create or modify persistent roles; sidebar visibility alone is not proof of CRUD authorization.", "npx playwright test tests/roles --headed --workers=1", "None specifically mapped"],
  Reports: ["Report pages, filters and read-only reporting behavior.", "Reports are treated as read-only; verify the source assertions rather than inferring untested behavior.", "npx playwright test tests/reports --headed --workers=1", "REP-BUG-001"],
  RBAC: ["Selected role-based navigation and API access observations.", "RBAC evidence is limited to explicit assertions. Sidebar visibility is not CRUD/API proof; write requests are protected.", "npm run test:rbac -- --headed --workers=1", "None specifically mapped"],
  Authentication: ["Login success/failure and authentication boundary behavior.", "No application mutation; credentials must come from environment configuration and must not be committed.", "npm run test:auth -- --headed --workers=1", "None specifically mapped"],
  "Authentication Setup": ["Role authentication setup and saved storage state used by dependent projects.", "Setup saves local browser authentication state only; it is not a business-data mutation.", "npm run test:setup:roles -- --headed --workers=1", "None specifically mapped"],
  Smoke: ["Small application readiness smoke suite.", "Smoke execution is separate from broader functional coverage; do not infer untested workflows.", "npm run test:smoke -- --headed --workers=1", "None specifically mapped"],
  "Framework Examples": ["Playwright framework examples retained as tooling examples, not application acceptance scenarios.", "These examples do not represent product behavior or persistent application changes.", "npx playwright test tests/smoke/example.spec.ts --headed --workers=1", "None"],
};

function safeModuleFile(module) {
  return module.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
}

function moduleDocument(module, moduleRows, submodule = null) {
  const profile = submodule ? moduleProfiles[submodule] : moduleProfilesByName[module];
  const purpose = profile?.[0] ?? `Scenarios grouped under ${module}${submodule ? ` / ${submodule}` : ""}.`;
  const safety = profile?.[1] ?? "Preserve network mutation protection. Captured/intercepted requests do not establish successful persistent changes.";
  const command = profile?.[2] ?? `npx playwright test tests/${module.toLowerCase().replace(/[^a-z0-9]+/g, "-")} --headed --workers=1`;
  const prerequisite = submodule === "Single Cylinder"
    ? "Run `npm run test:setup:admin -- --headed --workers=1` first if `playwright/.auth/admin.json` is not present; the cylinder script intentionally uses `--no-deps`."
    : "";
  const headings = [
    `# ${submodule ? `Assets - ${submodule}` : module}`,
    "",
    "## Module Purpose",
    "",
    purpose,
    "",
    "## Data Safety",
    "",
    safety,
    "",
  ].join("\n");
  const apiPaths = [...new Set(moduleRows.flatMap((row) => row.testedEndpoints))].sort();
  const sourceFiles = [...new Set(moduleRows.map((row) => row.sourceFile))].sort();
  const moduleRoles = [...new Set(moduleRows.map((row) => row.role))].sort();
  const generated = `## Generated Inventory\n\n- Discovered project executions: **${moduleRows.length}**\n- Scenario statuses: **Discovered; runtime verification pending**\n\n### Roles Covered\n\n${moduleRoles.map((role) => `- ${role}`).join("\n")}\n\n### Execution\n\nLocal interactive command:\n\n\`\`\`powershell\n${command}\n\`\`\`\n\n${prerequisite ? `${prerequisite}\n\n` : ""}Runtime verification after restructuring is pending; discovery does not mean tests passed.\n\n### Static API Path Patterns\n\n${apiPaths.length ? apiPaths.map((endpoint) => `- \`${endpoint}\``).join("\n") : "No literal endpoint patterns identified"}\n\nThese are source references, not runtime network evidence.\n\n### Source Files\n\n${sourceFiles.map((file) => `- \`${file}\``).join("\n")}\n\n### Complete Scenario Inventory\n\n${renderScenarioTable(moduleRows)}`;
  return `${headings}${generatedRegion(generated)}\n`;
}

const majorModules = [
  "Dashboard", "Assets", "Orders", "Returns", "Products", "Customers", "Vendors",
  "Trucks", "Warehouses", "Rental Rates", "Users", "Roles", "Reports", "RBAC",
  "Authentication", "Authentication Setup", "Smoke", "Framework Examples",
];
fs.mkdirSync(path.join(root, "docs", "modules"), { recursive: true });
for (const module of majorModules) {
  const moduleRows = rows.filter((row) => row.module === module);
  if (!moduleRows.length) continue;
  const file = path.join(root, "docs", "modules", `${safeModuleFile(module)}.md`);
  writeGeneratedDocument(file, moduleDocument(module, moduleRows), [
    /^## Functional Scope/m,
    /^## Complete Test Case Inventory/m,
    /^## API, Data Safety, and Limitations/m,
  ]);
}

const assetSubmodules = [...new Set(rows
  .filter((row) => row.module === "Assets" && row.submodule !== "General")
  .map((row) => row.submodule))]
  .sort();
for (const submodule of assetSubmodules) {
  const submoduleRows = rows.filter((row) => row.module === "Assets" && row.submodule === submodule);
  if (!submoduleRows.length) continue;
  const file = path.join(root, "docs", "modules", `assets-${safeModuleFile(submodule)}.md`);
  writeGeneratedDocument(file, moduleDocument("Assets", submoduleRows, submodule), [
    /^## Functional Scope/m,
    /^## Complete Test Case Inventory/m,
    /^## Data Safety and Known Limitations/m,
  ]);
}

console.log(JSON.stringify({
  discoveredExecutions: rows.length,
  uniqueSourceFileTitleScenarios: uniqueScenarioCount,
  projectOverlapExecutions: projectOverlap,
  primaryCategoryCounts,
  smokeExecutions: primaryCategoryCounts.Smoke ?? 0,
  functionalExecutions: primaryCategoryCounts.Functional ?? 0,
  diagnosticExecutions: primaryCategoryCounts.Diagnostic ?? 0,
  authenticationExecutions: primaryCategoryCounts.Authentication ?? 0,
  authenticationSetupExecutions: primaryCategoryCounts["Authentication setup"] ?? 0,
  frameworkExampleExecutions: primaryCategoryCounts["Framework example"] ?? 0,
  physicalSpecFiles: physicalSpecs.length,
  discoveredSourceFiles: discoveredFiles.size,
  undiscoveredSpecs: undiscovered,
  roleAssignmentCounts: roleCounts,
  moduleExecutionCounts: moduleCounts,
}, null, 2));
