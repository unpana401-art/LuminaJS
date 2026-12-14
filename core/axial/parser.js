function splitTopLevel(source, separator) {
    const parts = [];
    let depth = 0;
    let start = 0;

    for (let i = 0; i < source.length; i++) {
        const char = source[i];
        if (char === '(') depth++;
        if (char === ')') depth--;
        if (depth < 0) throw new Error('Hay un paréntesis de cierre sin pareja.');
        if (char === separator && depth === 0) {
            parts.push(source.slice(start, i).trim());
            start = i + 1;
        }
    }

    if (depth !== 0) throw new Error('Los paréntesis no están equilibrados.');
    parts.push(source.slice(start).trim());
    return parts;
}

function readGroup(source, start) {
    if (source[start] !== '(') throw new Error('Se esperaba un grupo entre paréntesis.');
    let depth = 0;

    for (let i = start; i < source.length; i++) {
        if (source[i] === '(') depth++;
        if (source[i] === ')') depth--;
        if (depth === 0) {
            return { value: source.slice(start + 1, i), end: i + 1 };
        }
    }

    throw new Error('Falta cerrar un paréntesis.');
}

function parseTerm(source) {
    const value = source.trim();
    if (/^[A-Za-z][A-Za-z0-9]*!$/.test(value)) {
        return { type: 'magnitude_marker', symbol: value.slice(0, -1), marker: '!' };
    }

    const match = value.match(/^([A-Za-z][A-Za-z0-9]*)_([A-Za-z][A-Za-z0-9]*)/);
    if (!match) throw new Error('No reconozco el término: ' + value);

    const principal = match[1];
    const condition = match[2];
    let cursor = match[0].length;
    const first = readGroup(value, cursor);
    cursor = first.end;

    let secondaryGroup = null;
    if (cursor < value.length) {
        const second = readGroup(value, cursor);
        cursor = second.end;
        secondaryGroup = splitTopLevel(second.value, ',').filter(Boolean);
    }

    if (cursor !== value.length) throw new Error('Hay símbolos que no pude interpretar en: ' + value);

    const inner = first.value.trim();
    const sequence = splitTopLevel(inner, '→').filter(Boolean);

    return {
        type: 'relation',
        principal,
        condition,
        related: sequence.length > 1 ? { type: 'sequence', items: sequence } : { type: 'element', value: inner },
        secondaryGroup
    };
}

function parseExpression(expression) {
    if (typeof expression !== 'string' || !expression.trim()) {
        throw new Error('Escribe una expresión para analizar.');
    }

    const normalized = expression.replace(/\\s+/g, ' ').trim();
    const chain = splitTopLevel(normalized, '→').filter(Boolean);
    if (chain.length > 1) {
        return { type: 'chain', items: chain.map(parseTerm) };
    }
    return parseTerm(normalized);
}

function describe(node) {
    if (node.type === 'magnitude_marker') {
        return ['Símbolo: ' + node.symbol, 'Marca adicional: !', 'Significado de !: pendiente de formalización.'];
    }

    const lines = [
        'Estructura principal: ' + node.principal,
        'Elemento condicionante (subíndice): ' + node.condition,
        'Elemento relacionado: ' + (node.related.type === 'sequence' ? node.related.items.join(' → ') : node.related.value)
    ];

    if (node.related.type === 'sequence') {
        lines.push('Tipo de relación interna: secuencia ordenada.');
    }

    if (node.secondaryGroup) {
        lines.push('Grupo adicional: ' + node.secondaryGroup.join(', '));
        lines.push('Interpretación del grupo adicional: pendiente de definición.');
    }

    lines.push('No se han deducido propiedades matemáticas no definidas.');
    return lines;
}

module.exports = { parseExpression, describe };
