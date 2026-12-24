// Each ten-day studio yields a small page that can run in Orbit's script-free preview.
const studios = [
  [
    "Reading list",
    "Help a classmate pick their first Linux reference.",
    "reading",
    "ol",
    "li",
    "Put the first five readings in the order you would teach them.",
    "Build a numbered list with one item per reading.",
    "Give every item a summary that explains when it is useful.",
    "Add a completed section and move one item into it.",
    "Use a CSS counter or ::marker to distinguish the order.",
    "Test a title as long as a paragraph. Keep numbers aligned.",
  ],
  [
    "Course directory",
    "Help someone compare learning paths at a glance.",
    "directory",
    "section",
    "article",
    "Write a two-line pitch for three paths, each with a prerequisite.",
    "Use one article per path inside a named section.",
    "Separate prerequisites from outcomes with subheadings.",
    "Add a time estimate to each card using consistent units.",
    "Make a wrapping grid with repeat(auto-fit,minmax(min(14rem,100%),1fr)).",
    "Check that headings stay aligned with unequal amounts of text.",
  ],
  [
    "Study timer guide",
    "Explain intervals and breaks without relying on animation.",
    "intervals",
    "dl",
    "dt",
    "Choose three intervals and give each a specific purpose.",
    "Define interval names with dt and explanations with dd inside a dl.",
    "Add a worked one-hour session that includes breaks.",
    "Add what to do if a session is interrupted halfway.",
    "Use tabular numerals and a contrasting stripe for each term.",
    "Double the type size. Make sure definitions stay with their terms.",
  ],
  [
    "Data report",
    "Explain your own study minutes in a weekly report.",
    "report",
    "table",
    "th",
    "Collect seven daily values from Me or make an explicitly labeled sample.",
    "Give the table a caption and scope each column header.",
    "Include minutes and percent of goal using the same rounding rule.",
    "Add a total row and verify it independently in DataLab.",
    "Use right-aligned numbers and horizontal borders for scanning.",
    "Check that a zero-minute day is distinct from a missing value.",
  ],
  [
    "Research FAQ",
    "Make common questions easier to explore with a keyboard.",
    "faq",
    "details",
    "summary",
    "Write six questions about model testing, ordered from beginner to advanced.",
    "Use details and summary so answers can be expanded without JavaScript.",
    "Add an example of a misleading accuracy score to one answer.",
    "Expand the first answer using the open attribute.",
    "Give summary:focus-visible a high contrast outline and offset.",
    "Use only Tab, Space and Enter to open and close every answer.",
  ],
  [
    "Project brief",
    "Design a usable offline form for planning an experiment.",
    "brief",
    "fieldset",
    "label",
    "Decide which fields are essential to define an experiment.",
    "Group related inputs in a fieldset with a short legend.",
    "Associate each label with a unique input id using for.",
    "Add a required title and a number field with a realistic minimum.",
    "Style checked choices with the accent-color property.",
    "Click each label and verify that its field receives focus. Keep the form local.",
  ],
  [
    "Process diagram",
    "Teach how a request moves through an HTTP server.",
    "process",
    "figure",
    "figcaption",
    "List the steps from incoming bytes to an HTTP response.",
    "Draw the sequence with a CSS flex row of labeled boxes inside figure.",
    "Provide a figcaption that summarizes the whole exchange.",
    "Add a second diagram for a missing resource with a 404 response.",
    "Use dashed borders for error paths so color is optional.",
    "Check that wrapping at 375 px preserves the intended reading order.",
  ],
  [
    "Field journal",
    "Publish a short account of a debugging session.",
    "journal",
    "article",
    "time",
    "Choose a bug and record the symptom before describing its fix.",
    "Add an article with a machine-readable date in a time element.",
    "Quote the exact failing message inside pre and code.",
    "Include a before and after example with the smallest change possible.",
    "Limit prose width to 65ch and give long code an overflow rule.",
    "Test a 100-character error line. Only the code block should scroll.",
  ],
  [
    "Progress dashboard",
    "Summarize progress in three subjects.",
    "dashboard",
    "section",
    "progress",
    "Write the number of passed and planned lessons for each subject.",
    "Use a labeled progress element with a numeric value and max for each.",
    "Include the raw ratio in visible text next to each bar.",
    "Show a next action for the subject furthest from completion.",
    "Use CSS custom properties to coordinate spacing and bar color.",
    "Set one value to zero and one to its maximum. Verify both states.",
  ],
  [
    "Portfolio review",
    "Bring your strongest project work together in a portfolio.",
    "showcase",
    "main",
    "article",
    "Choose three artifacts and write one concrete outcome per project.",
    "Place a self-contained article for each artifact inside main.",
    "Write a case study explaining why a design changed after testing.",
    "Add a short introduction that states what you are learning next.",
    "Use a media query to switch from one column to two at a comfortable width.",
    "Review the site with the focus outlines visible and no horizontal overflow.",
  ],
];
export const webProjects = studios.map(
  ([title, why, stem, parent, child, ...steps], i) => {
    const filename = stem + ".html";
    const days = [
      steps[0],
      steps[1],
      steps[2],
      steps[3],
      steps[4],
      steps[5],
      "Switch Preview between 375 px and full width. Save one change that improves the smaller layout for this project.",
      "Remove the style block temporarily. Check heading order and structure, then restore the styles.",
      "Save " +
        filename +
        " and run the structure test. Remove one required element to confirm the check catches it, then repair the page.",
      "Add the page as an app from Editor. Open it from Launcher and explain how it solves the brief in Notes.",
    ];
    const head =
      '<!doctype html>\n<html lang="en">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>' +
      title +
      "</title>\n<style>\nbody { font: 1rem/1.6 system-ui; max-width: 60rem; margin: auto; padding: 1rem; }\n</style>\n<h1>" +
      title +
      "</h1>\n";
    const example =
      "<" +
      parent +
      ">\n  <" +
      child +
      ">" +
      title +
      "</" +
      child +
      ">\n</" +
      parent +
      ">";
    const test = `python3 -B - <<'PY'
from html.parser import HTMLParser
from pathlib import Path
class Inspector(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags=set()
        self.depth=0
        self.nested=False
        self.heading=False
        self.reading=False
    def handle_starttag(self, tag, attrs):
        self.tags.add(tag)
        if tag=='h1': self.reading=True
        if tag=='${parent}': self.depth+=1
        if tag=='${child}' and self.depth: self.nested=True
    def handle_endtag(self, tag):
        if tag=='h1': self.reading=False
        if tag=='${parent}': self.depth=max(0,self.depth-1)
    def handle_data(self, data):
        if self.reading and data.strip(): self.heading=True
page=Inspector()
page.feed(Path('${filename}').read_text())
page.close()
assert page.heading and 'title' in page.tags, 'Include a title and a nonempty h1'
assert page.nested, 'Place ${child} inside ${parent}'
assert 'script' not in page.tags, 'This preview supports HTML and inline CSS'
PY`;
    return {
      title,
      why,
      days,
      filename,
      task: steps[1],
      hint: steps[4],
      example,
      starter: head + "</html>",
      solution: head + example + "\n</html>",
      test,
    };
  },
);
