// Grammatica Batch per comandi Windows, percorsi, variabili e parametri.
// I backslash nei percorsi Batch non sono escape delle virgolette.
(() => {
    if (!window.hljs) return;
    window.hljs.registerLanguage("batch", (hljs) => {
        const variable = {
            scope: "variable",
            variants: [
                { match: /%%(?:~[a-z]+)?[a-z]/i },
                { match: /%~[a-z]*[0-9*]/i },
                { match: /%[0-9*]/ },
                { match: /%[^%\r\n]+%/ },
                { match: /![^!\r\n]+!/ }
            ],
            relevance: 0
        };
        const escaped = { scope: "char.escape", match: /\^./, relevance: 0 };
        return {
            name: "Windows Batch",
            aliases: ["batchfile"],
            case_insensitive: true,
            keywords: {
                $pattern: /[a-z_][a-z0-9_.-]*/i,
                keyword: "if else goto for in do call exit not exist errorlevel defined equ neq lss leq gtr geq",
                built_in: "echo set setlocal endlocal shift break assoc attrib cd chdir chcp choice cls cmd color copy date del dir erase fc find findstr forfiles ftype help hostname icacls ipconfig md mkdir mklink more move msg net netsh netstat nslookup path pause ping popd powershell pwsh pushd rd reg regedit ren rename rmdir robocopy rundll32 sc schtasks setx sfc shutdown sort start subst systeminfo takeown taskkill tasklist time timeout title tree type ver vol where whoami wmic xcopy fltmc",
                literal: "on off nul true false"
            },
            contains: [
                hljs.COMMENT(/^\s*@?rem(?:\s|$)/, /$/, { relevance: 0 }),
                hljs.COMMENT(/^\s*::/, /$/, { relevance: 0 }),
                { scope: "symbol", match: /^\s*:[^:\s][^\r\n]*/, relevance: 0 },
                variable,
                escaped,
                { scope: "string", begin: /"/, end: /"|$/, contains: [escaped, variable], relevance: 0 },
                { scope: "type", match: /\bREG_(?:SZ|DWORD|QWORD|BINARY|MULTI_SZ|EXPAND_SZ|NONE)\b/i, relevance: 0 },
                { scope: "attr", match: /\/[a-z?][a-z0-9_:-]*/i, relevance: 0 },
                { scope: "number", match: /\b(?:0x[\da-f]+|\d+)\b/i, relevance: 0 },
                { scope: "operator", match: /&&|\|\||[&|<>=()]/, relevance: 0 },
                { scope: "meta", match: /@/, relevance: 0 }
            ]
        };
    });
})();
