// Run once in the project owner's Google Apps Script account.
// The owner can preview or unpublish the form from Google Forms.
function createOrbitFeedback() {
  const settings = PropertiesService.getScriptProperties();
  const previous = settings.getProperty("ORBIT_FORM_ID");
  if (previous) {
    console.log(FormApp.openById(previous).getPublishedUrl());
    return;
  }
  const form = FormApp.create("Help shape Orbit", false);
  form.setDescription("Tell Priyanshu Bisht about one study session. A specific example helps us prioritize the next fix. Please leave out personal details, passwords, API keys and private links.")
    .setCollectEmail(false).setPublishingSummary(false)
    .setConfirmationMessage("Thank you for helping improve Orbit. Your response is saved.");
  form.addMultipleChoiceItem().setTitle("Where did you use Orbit?")
    .setChoiceValues(["Windows desktop","Web preview","Local browser edition","I could not finish installation"]).setRequired(true);
  form.addScaleItem().setTitle("How easy was it to get started?").setBounds(1,5)
    .setLabels("I got stuck","I started studying immediately").setRequired(true);
  form.addListItem().setTitle("Which part would you like to discuss?")
    .setChoiceValues(["Installation or speed","Focus and Me","Academy","Browser or downloads","Linux and Store","Android","Nora","Notes and Player","Keys and music","Accessibility","Something else"]).setRequired(true);
  form.addParagraphTextItem().setTitle("What were you trying to do?")
    .setHelpText("Mention the last step that worked and what happened next.").setRequired(true);
  form.addParagraphTextItem().setTitle("What should Orbit do differently next time?")
    .setHelpText("A feature, a missing course, a small improvement or something we should keep.");
  form.addMultipleChoiceItem().setTitle("How much memory does this computer have?")
    .setChoiceValues(["4 GB or less","8 GB","12–16 GB","More than 16 GB","Unsure"]);
  form.setPublished(true);
  settings.setProperty("ORBIT_FORM_ID",form.getId());
  console.log(form.getPublishedUrl());
}
