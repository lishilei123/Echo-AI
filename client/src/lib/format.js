export function formatTime(ts) {
    return new Intl.DateTimeFormat('zh-CN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    }).format(ts);
}
export function formatDate(ts) {
    return new Intl.DateTimeFormat('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(ts);
}
export function monthLabel(ts) {
    return new Intl.DateTimeFormat('zh-CN', {
        year: 'numeric',
        month: 'long',
    }).format(ts);
}
export function inviteUrl(token) {
    return `${window.location.origin}/invite/${token}`;
}
