"""Unique scenario keys also name logs and captures in Actions artifacts."""
SUITES = {
    "boundary": ["search_profiles", "search_profiles --accounts", "ai_restart", "actions smart", "integration", "lifecycle", "upgrade", "recipients", "html_privacy"],
    "core": ["date_ui", "search_profiles", "perf", "drag", "ai_restart"],
    "reading": ["smime", "recipients", "recipients --headers", "html_privacy",
                "html_thread", "thread_subject", "signature", "signature --dialogs --light"],
    "layout": ["actions smart", "actions smart --light", "scale --peer", "scale --peer --dark"],
    "history": ["upgrade smart --historical 1.0.3", "upgrade smart --historical 1.1.4", "upgrade smart --historical 1.2.0", "upgrade smart --historical 1.2.1", "ai_restart --crash"],
    "delivery": ["recipients --corpus", "search_profiles --accounts", "drag --smtp", "ai_restart --cross-client"],
    "integration": ["upgrade", "ai_restart --from-130", "integration", "integration --custom", "lifecycle"],
}
