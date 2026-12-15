/* Графовый движок: модель узлов/связей, индексы, валидация целостности.
 * Не зависит ни от конкретной эпохи, ни от рендерера, ни от DOM. */

import { buildRelationIndex, relationsOfNode, relationInfo } from './relationship-engine.js';

export function createGraph() {
  const nodes = new Map();
  const relations = new Map();
  let relationIdx = buildRelationIndex([]);

  function rebuildIndex() {
    relationIdx = buildRelationIndex([...relations.values()]);
  }

  return {
    /* --- мутации --- */
    addNode(node) {
      if (!node || !node.id) throw new Error('graph: node without id');
      if (nodes.has(node.id)) throw new Error(`graph: duplicate node id ${node.id}`);
      nodes.set(node.id, node);
      return node;
    },
    addRelation(rel) {
      if (!rel || !rel.id) throw new Error('graph: relation without id');
      if (relations.has(rel.id)) throw new Error(`graph: duplicate relation id ${rel.id}`);
      relations.set(rel.id, rel);
      rebuildIndex();
      return rel;
    },
    removeRelation(id) { relations.delete(id); rebuildIndex(); },

    /* --- чтение --- */
    getNode(id) { return nodes.get(id) || null; },
    getRelation(id) { return relations.get(id) || null; },
    hasNode(id) { return nodes.has(id); },
    allNodes() { return [...nodes.values()]; },
    allRelations() { return [...relations.values()]; },
    nodeCount() { return nodes.size; },
    relationCount() { return relations.size; },
    relationsOf(id) { return relationsOfNode(relationIdx, id); },
    relationIndex() { return relationIdx; },
    nodesByIds(ids) { return ids.map((id) => nodes.get(id)).filter(Boolean); },

    /* Узлы магистрали / ветви. */
    nodesByTrunk(trunk) { return [...nodes.values()].filter((n) => n.trunk === trunk); },
    nodesByBranch(trunk, branch) {
      return [...nodes.values()].filter((n) => n.trunk === trunk && n.branch === branch);
    },

    /* Целостность: связи не должны ссылаться на несуществующие узлы. */
    integrity() {
      const missing = [];
      for (const rel of relations.values()) {
        if (!nodes.has(rel.from)) missing.push({ relation: rel.id, missing: rel.from });
        if (!nodes.has(rel.to)) missing.push({ relation: rel.id, missing: rel.to });
      }
      return { ok: missing.length === 0, missing, nodes: nodes.size, relations: relations.size };
    },

    /* Самопроверка связи: тип, обязательные поля (используется валидатором). */
    validateRelation(rel) {
      const problems = [];
      const info = relationInfo(rel.type);
      if (!rel.id) problems.push('нет id');
      if (!rel.from || !rel.to) problems.push('нет from/to');
      if (rel.from === rel.to) problems.push('связь узла с самим собой');
      if (!rel.rationale || rel.rationale.length < 15) problems.push('нет обоснования (rationale)');
      if (!Array.isArray(rel.sources)) problems.push('sources должен быть массивом');
      if (info.requiresSource && (!Array.isArray(rel.sources) || rel.sources.length === 0)) {
        problems.push(`тип ${rel.type} требует источник`);
      }
      if (!['high', 'medium', 'low', 'unverified'].includes(rel.confidence)) problems.push('некорректная confidence');
      if (!['OBSERVED', 'DERIVED', 'CLAIMED', 'NOT_TESTED', 'CONFLICTED', 'RESIDUAL'].includes(rel.epistemicStatus)) problems.push('некорректный epistemicStatus');
      return problems;
    },

    toJSON() {
      return { nodes: [...nodes.values()], relations: [...relations.values()] };
    },
  };
}

/* Построение графа из плоского набора: узлы магистралей + связи из файлов relations. */
export function buildGraph({ nodes = [], relations = [] }) {
  const graph = createGraph();
  for (const node of nodes) graph.addNode(node);
  for (const rel of relations) {
    if (!graph.hasNode(rel.from) || !graph.hasNode(rel.to)) continue; // связи на несуществующие узлы отбрасываются с записью в integrity
    graph.addRelation(rel);
  }
  return graph;
}
