export function shouldProcessContentType(contentType: string): boolean {
    if (!contentType) return false;

    const processableTypes = [
        'text/',
        'application/javascript',
        'application/json',
        'text/javascript',
        'text/json'
    ];

    return processableTypes.some(type => contentType.includes(type));
}

export function isHtmlContent(contentType: string): boolean {
    if (!contentType) return false;
    return contentType.includes('text/html');
}