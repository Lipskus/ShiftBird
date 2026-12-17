// Characterize the pinned store package only. QA!PASS means the observation
// matched the baseline, including the known loss of the unsaved OR choice.
(async () => {
  const wait = async predicate => {
    for (let i = 0; i < 150; i++) {
      if (predicate()) return;
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    throw Error("Finder did not settle");
  };
  try {
    await wait(() => !!el("saved").onchange);
    await new Promise(resolve => setTimeout(resolve, 400));
    const profiles = (await safeLocal.get("saved")).saved || [];
    if (!profiles.length) {
      el("clear").click();
      document.querySelector(".rule input").value = "Regaty";
      el("and").click();
      el("save").click();
      el("title").value = "Observation";
      el("store").click();
      await wait(() => el("naming").hidden && !el("or").disabled);
      el("or").click();
      await remembering;
      if (read().and || !(await safeLocal.get("saved")).saved[0].q.and)
        throw Error("OR draft or saved AND missing");
      document.title = "QA!PASS saved AND, selected OR";
    } else {
      if (profiles.length !== 1 || profiles[0].title !== "Observation" ||
          el("saved").value !== "0" || !read().and || !profiles[0].q.and)
        throw Error("Unexpected reopen state");
      document.title = "QA!PASS reproduced lost OR on reopen";
    }
  } catch (error) {
    document.title = "ERR " + String(error);
  }
})();
