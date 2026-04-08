interface Window {
    plausible?: (
        eventName: string,
        options?: { props?: Record<string, unknown>; u?: string }
    ) => void
}