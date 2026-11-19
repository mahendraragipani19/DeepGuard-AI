from pydantic import BaseModel
from typing import Dict, Any, List, Optional

class ServiceHealthResponse(BaseModel):
    status: str
    service: str
    version: str
    device: str
    model_loaded: bool
    active_model: Optional[str] = None
    supported_models: List[str]
    system_info: Dict[str, Any]

class ModelInfo(BaseModel):
    model_name: str
    architecture: str
    checkpoint_exists: bool
    checkpoint_path: str
    description: str
    parameters: Optional[int] = None
    evaluation_available: bool

class ModelsListResponse(BaseModel):
    models: List[ModelInfo]
