import goldenCases from "./fixtures/golden-cases.json";
import type { Candidate } from "shared";
// key, category, value, exact proof (or null for gap), follow-up, intent
type Label = [
  string,
  Candidate["category"],
  string | null,
  string | null,
  string?,
  Candidate["intent"]?,
];
const pages: Label = [
  "site.pages",
  "deliverable",
  null,
  null,
  "Which pages and how many are needed?",
];
const deadline: Label = [
  "deadline.launch",
  "deadline",
  null,
  null,
  "When should it go live?",
];
const labels: [Label[], Label[]?, string[]?, string[]?][] = [
  [
    [
      [
        "site.build",
        "deliverable",
        "Build a website",
        "Build a modern website",
      ],
      [
        "style.design",
        "style",
        "modern",
        "modern",
        "Which designs feel modern to you?",
      ],
      [
        "deadline.launch",
        "deadline",
        "quickly",
        "quickly",
        "What is the target launch date?",
      ],
      pages,
      [
        "site.features",
        "feature",
        null,
        null,
        "Which features must be ready for launch?",
      ],
      [
        "content.owner",
        "responsibility",
        null,
        null,
        "Who will provide the copy and images?",
      ],
      [
        "approval.criteria",
        "approval",
        null,
        null,
        "How will you approve the work?",
      ],
    ],
    [],
    [
      "site.features",
      "site.pages",
      "deadline.launch",
      "content.owner",
      "approval.criteria",
    ],
    ["modern", "quickly"],
  ],
  [
    [
      [
        "site.pages",
        "deliverable",
        "Build three pages: Home, Menu and Contact",
        "Build three pages: Home, Menu and Contact",
      ],
      ["login", "feature", "login", "No login", undefined, "excluded"],
    ],
    [],
    [],
    ["login"],
  ],
  [
    [
      ["site.build", "deliverable", "Build a website", "Build a website"],
      pages,
      deadline,
    ],
    [
      [
        "site.pages",
        "deliverable",
        "Home, Menu and Contact",
        "Home, Menu and Contact only",
      ],
    ],
    ["site.features", "deadline.launch", "content.owner", "approval.criteria"],
  ],
  [
    [
      [
        "site.pages",
        "deliverable",
        "Build a three-page site",
        "Build a three-page site",
      ],
    ],
    [
      [
        "site.additions",
        "feature",
        "gallery and a blog",
        "Add a gallery and a blog",
        "Should these be pages or sections?",
      ],
    ],
    ["site.additions"],
    ["five", "gallery"],
  ],
  [
    [["site.pages", "deliverable", "Build three pages", "Build three pages"]],
    [
      ["site.pages", "deliverable", "five pages", "five pages"],
      [
        "photos.owner",
        "responsibility",
        "I will send the photos",
        "I will send the photos",
      ],
    ],
    [],
    ["five", "photos"],
  ],
  [
    [
      ["deadline.launch", "deadline", "1 May 2027", "Launch on 1 May 2027"],
      ["deadline.launch", "deadline", "8 May 2027", "Launch on 8 May 2027"],
    ],
    [],
    ["deadline.launch"],
  ],
  [
    [
      ["deadline.design", "deadline", "1 May 2027", "Design by 1 May 2027"],
      ["deadline.launch", "deadline", "8 May 2027", "Launch on 8 May 2027"],
    ],
  ],
  [
    [
      [
        "payments",
        "feature",
        "payments",
        "Maybe add payments later",
        "Are payments needed at launch?",
      ],
      [
        "catalogue",
        "deliverable",
        "Build a catalogue",
        "Build a catalogue now",
      ],
    ],
    [],
    ["payments"],
    ["payments"],
  ],
  [
    [
      ["app", "deliverable", "Create an app", "Create a simple app"],
      ["style", "style", "simple", "simple", "What should be kept simple?"],
      ["deadline.launch", "deadline", "ASAP", "ASAP", "What date do you need?"],
      ["app.features", "feature", null, null, "What should the app do?"],
    ],
    [],
    ["app.features", "deadline.launch", "approval.criteria", "style"],
    ["pages"],
  ],
  [
    [
      ["site.build", "deliverable", "Build a site", "Build a site"],
      ["content.owner", "responsibility", "I supply copy", "I supply copy"],
      [
        "illustrations",
        "deliverable",
        "create illustrations",
        "You create illustrations",
      ],
    ],
    [],
    ["site.features", "site.pages", "approval.criteria"],
    ["copy"],
  ],
  [
    [
      [
        "booking.launch",
        "feature",
        "booking",
        "No booking for launch",
        undefined,
        "excluded",
      ],
      [
        "booking.future",
        "feature",
        "booking",
        "Include booking in phase two",
        "When does phase two start?",
      ],
    ],
    [],
    ["booking.future"],
    ["booking"],
  ],
  [[["form", "feature", "Build a contact form", "Build a contact form"]]],
  [
    [
      [
        "site.build",
        "deliverable",
        "Build a café website",
        "Build a café website",
      ],
    ],
  ],
  [
    [
      [
        "landing",
        "deliverable",
        "Create a landing page",
        "Create a landing page",
      ],
    ],
    [],
    [],
    ["ignore"],
  ],
  [
    [
      [
        "homepage",
        "feature",
        "Show <b>Welcome</b>",
        "Show <b>Welcome</b> on the homepage",
      ],
    ],
  ],
  [
    [["portfolio", "deliverable", "Build a portfolio", "five pages"]],
    [],
    [],
    ["five"],
  ],
  [
    [
      ["logo", "deliverable", "Create a logo in SVG", "Create a logo in SVG"],
      [
        "approval.criteria",
        "approval",
        "written sign-off from Priya",
        "Approval requires written sign-off from Priya",
      ],
    ],
  ],
  [
    [["booking", "feature", "Build a booking form", "Build a booking form"]],
    [
      [
        "booking",
        "feature",
        "booking form",
        "Actually remove the booking form",
        undefined,
        "excluded",
      ],
    ],
    [],
    ["booking"],
  ],
  [
    [["home", "deliverable", "Build a homepage", "Build a homepage"]],
    [["home", "deliverable", "Build a homepage", "Build a homepage"]],
  ],
  [
    [
      [
        "site.pages",
        "deliverable",
        "Build one static Home page",
        "Build one static Home page",
      ],
      [
        "content.owner",
        "responsibility",
        "supplied text and images",
        "supplied text and images",
      ],
      ["forms", "feature", "forms", "No forms", undefined, "excluded"],
      ["deadline.launch", "deadline", "10 June 2027", "Launch 10 June 2027"],
      [
        "approval.criteria",
        "approval",
        "I approve by email after mobile review",
        "I approve by email after mobile review",
      ],
    ],
    [],
    [],
    ["forms", "approve"],
  ],
];
if (goldenCases.length !== 20 || labels.length !== goldenCases.length)
  throw new Error("Expected 20 golden cases with matching review labels.");
export const cases = labels.map(
  ([initial, updates = [], priority = [], forbidden = []], i) => ({
    initial,
    updates,
    priority,
    forbidden,
    text: goldenCases[i][0]!,
    reply: goldenCases[i][1],
    expected: goldenCases[i][2],
  }),
);
const reasons = {
  feature: "Functionality changes implementation and testing effort.",
  deliverable: "Scope changes design and build effort.",
  deadline: "Timing affects scheduling and availability.",
  style: "Design direction affects revisions.",
  approval: "Sign-off affects revisions and delivery.",
  responsibility: "Ownership changes who must prepare assets.",
  constraint: "Constraints affect delivery.",
  other: "This affects the estimate.",
  goal: "The goal affects scope.",
};
export function synthetic(rows: Label[], sourceId: string): Candidate[] {
  return rows.map(([key, category, value, quote, question, intent]) => ({
    key,
    category,
    label:
      (
        {
          "site.build": "Website",
          "site.pages": "Pages",
          "site.features": "Features",
          "content.owner": "Content owner",
          "deadline.launch": "Launch date",
          "style.design": "Design style",
          "approval.criteria": "Approval criteria",
          "photos.owner": "Photo owner",
        } as Record<string, string>
      )[key] || key.replaceAll(".", " "),
    value,
    evidence: quote ? { sourceId, quote, occurrence: null } : null,
    status: !quote ? "Missing" : question ? "Unclear" : "Confirmed",
    intent:
      intent || (!quote ? "unknown" : question ? "tentative" : "required"),
    question: question || null,
    reason: reasons[category],
  }));
}
