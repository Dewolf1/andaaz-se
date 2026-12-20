"""Synthetic Strands input for the local player and offline regression tests."""

import json

from strands.models import Model

from backend.relook import run_relook


class ScriptedModel(Model):
    """Drive the real Strands tool loop with scripted model stream events."""

    def __init__(self, responses):
        self.config = {"model_id": "offline-fixture"}
        self.responses = iter(responses)
        self.turns = []

    def get_config(self):
        return self.config

    def update_config(self, **model_config):
        self.config.update(model_config)

    def structured_output(self, *args, **kwargs):
        raise NotImplementedError("The fixture supplies scripted stream events only.")

    async def count_tokens(self, *args, **kwargs):
        return 0

    async def stream(self, messages, *args, **kwargs):
        self.turns.append(json.loads(json.dumps(messages)))
        name, inputs = next(self.responses)
        yield {"messageStart": {"role": "assistant"}}
        if name:
            yield {"contentBlockStart": {"start": {"toolUse": {
                "toolUseId": f"call{len(self.turns)}", "name": name}}}}
            yield {"contentBlockDelta": {"delta": {"toolUse": {"input": json.dumps(inputs)}}}}
        else:
            yield {"contentBlockDelta": {"delta": {"text": "Review submitted."}}}
        yield {"contentBlockStop": {}}
        yield {"messageStop": {"stopReason": "tool_use" if name else "end_turn"}}


INSPECT = ("inspect_frames", {"start_ms": 2400, "end_ms": 2900, "interval_ms": 500})
ABSTAIN = ("submit_review", {"outcome": "abstain"})
END = (None, None)


async def run_illustrated_review(pack, events):
    """Two authored carrot observations leave both actions plausible."""
    async def inspect(start, end, interval, candidates, limit):
        frames = [
            {"frame_id": "dense-1", "timestamp_ms": 2450, "visual_id": "carrot-1", "visible_ingredient": "carrot"},
            {"frame_id": "dense-2", "timestamp_ms": 2650, "visual_id": "carrot-2", "visible_ingredient": "carrot"},
        ]
        return [frame for frame in frames if frame["visual_id"] in candidates
                and start <= frame["timestamp_ms"] <= end][:limit]

    return await run_relook(pack, events, ScriptedModel([INSPECT, ABSTAIN, END]), inspect)
