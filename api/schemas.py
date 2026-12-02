from pydantic import BaseModel, Field


class PersonalizedRequest(BaseModel):
    user_idx: int = Field(ge=0)
    limit: int = Field(default=20, ge=1, le=100)


class DiscoveryRequest(BaseModel):
    song_id: str = Field(min_length=1, max_length=128)
    limit: int = Field(default=20, ge=1, le=100)
    cross_genre: bool = True


class ExploreRequest(BaseModel):
    song_ids: list[str] = Field(min_length=1, max_length=50)
    limit: int = Field(default=20, ge=1, le=100)
    cold_only: bool = False


class InterestRequest(PersonalizedRequest):
    cold_only: bool = False


class SemanticRequest(BaseModel):
    query: str = Field(min_length=1, max_length=1000)
    limit: int = Field(default=20, ge=1, le=100)
