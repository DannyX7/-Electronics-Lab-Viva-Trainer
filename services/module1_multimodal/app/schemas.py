from pydantic import BaseModel, Field


class TextQuestionRequest(BaseModel):
    question: str = Field(min_length=4, max_length=1500, description="Electronics circuit question")
    experiment_title: str | None = Field(default=None, max_length=200)


class TextQuestionResponse(BaseModel):
    explanation: str
    formula: str
    example: str


class AudioVivaResponse(BaseModel):
    transcript: str
    accuracy_score: float = Field(ge=0.0, le=100.0)
    gaps: list[str]


class VideoMCQ(BaseModel):
    question: str
    options: list[str] = Field(min_length=2, max_length=6)
    answer: str


class VideoDemoResponse(BaseModel):
    summary: str
    steps: list[str]
    mcqs: list[VideoMCQ]


class ImageCircuitResponse(BaseModel):
    components: list[str]
    wiring_issues: list[str]
    verdict: str
