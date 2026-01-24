import {defineConfig} from 'vite';
import {readFileSync} from 'fs';
import {resolve} from 'path';

function minifyHtml(html: string): string {
    try {
        const {minify} = require('html-minifier-terser');

        const result = minify(html, {
            collapseWhitespace: true,
            removeComments: true,
            minifyCSS: true,
            minifyJS: {
                mangle: false,
                compress: {
                    drop_console: false,
                    drop_debugger: true
                }
            },
            useShortDoctype: true,
            removeEmptyAttributes: true,
            removeAttributeQuotes: false,
            keepClosingSlash: false,
            caseSensitive: false,
            continueOnParseError: true,
            conservativeCollapse: true,
            preserveLineBreaks: false,
            removeOptionalTags: true,
            removeRedundantAttributes: true,
            removeScriptTypeAttributes: true,
            removeStyleLinkTypeAttributes: true,
            sortAttributes: true,
            sortClassName: true
        });

        return result || html;
    } catch (error) {
        console.error('HTML minification failed:', (error as Error).message);
        return html;
    }
}

export default defineConfig(({mode}) => {
    const templatePath = resolve(__dirname, 'templates', 'inject.html');
    let injectionHtml: string;

    try {
        const rawHtml = readFileSync(templatePath, 'utf8').trim();
        injectionHtml = minifyHtml(rawHtml);
    } catch (error) {
        console.error(`Error reading template ${templatePath}:`, (error as Error).message);
        injectionHtml = '<script>console.error("Template not found");</script>';
    }

    return {
        define: {
            __TARGET_HOSTNAME__: JSON.stringify('fantastic-packages.github.io'),
            __TARGET_PROTOCOL__: JSON.stringify('https'),
            __ENABLE_CORS__: JSON.stringify('true'),
            __ENABLE_HTML_INJECTION__: JSON.stringify('true'),
            __ENABLE_CONTENT_REPLACEMENT__: JSON.stringify('true'),
            __REMOVE_SECURITY_HEADERS__: JSON.stringify('false'),
            __ACCESS_CONTROL_ORIGIN__: JSON.stringify('*'),
            __REFERER__: JSON.stringify('https://fantastic-packages.github.io/'),
            __START_PATH__: JSON.stringify('/releases'),
            __INJECTION_HTML__: JSON.stringify(injectionHtml)
        },
        build: {
            lib: {
                entry: 'src/index.ts',
                name: 'CFWorker',
                fileName: 'index',
                formats: ['es']
            },
            outDir: 'dist',
            emptyOutDir: true,
            target: 'esnext'
        }
    };
});