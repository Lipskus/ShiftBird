"""Unique scenario keys also name logs and captures in Actions artifacts."""
SUITES = {
    "core": ["date_ui", "search_profiles", "perf", "drag", "ai_restart"],
    "reading": ["smime", "recipients", "recipients --headers", "html_privacy",
                "html_thread", "thread_subject", "signature", "signature --dialogs --light"],
    "layout": ["actions smart", "actions smart --light", "scale --peer", "scale --peer --dark"],
    "delivery": ["search_profiles --accounts", "drag --smtp", "ai_restart --cross-client"],
    "integration": ["upgrade", "ai_restart --from-130", "integration", "integration --custom", "lifecycle"],
}
