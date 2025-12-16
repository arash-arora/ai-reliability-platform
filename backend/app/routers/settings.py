from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any, Optional
from pydantic import BaseModel
from datetime import datetime
import os
import json

router = APIRouter(prefix="/settings", tags=["Settings"])

# In-memory config store (in production, this would be ClickHouse or a config DB)
_model_config = {
    "providers": {
        "openai": {
            "enabled": True,
            "api_key": "",
            "models": ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-4", "gpt-3.5-turbo", "o1-preview", "o1-mini"]
        },
        "azure_openai": {
            "enabled": False,
            "api_key": "",
            "api_base": "",  # e.g., https://your-resource.openai.azure.com
            "api_version": "2024-02-15-preview",
            "deployment_name": "",  # Your Azure deployment name
            "models": ["gpt-4", "gpt-4-turbo", "gpt-35-turbo", "gpt-4o"]
        },
        "anthropic": {
            "enabled": False,
            "api_key": "",
            "models": ["claude-3-5-sonnet-20241022", "claude-3-opus-20240229", "claude-3-sonnet-20240229", "claude-3-haiku-20240307"]
        },
        "aws_bedrock": {
            "enabled": False,
            "aws_access_key_id": "",
            "aws_secret_access_key": "",
            "aws_region_name": "us-east-1",
            "models": [
                "anthropic.claude-3-5-sonnet-20241022-v2:0",
                "anthropic.claude-3-sonnet-20240229-v1:0",
                "anthropic.claude-3-haiku-20240307-v1:0",
                "amazon.titan-text-express-v1",
                "meta.llama3-1-70b-instruct-v1:0",
                "meta.llama3-1-8b-instruct-v1:0"
            ]
        },
        "gcp_vertex": {
            "enabled": False,
            "vertex_project": "",  # GCP Project ID
            "vertex_location": "us-central1",  # e.g., us-central1, europe-west4
            "vertex_credentials": "",  # Path to service account JSON or JSON string
            "models": ["gemini-1.5-pro", "gemini-1.5-flash", "gemini-1.0-pro", "text-bison@002", "chat-bison@002"]
        },
        "groq": {
            "enabled": False,
            "api_key": "",
            "models": ["llama-3.1-70b-versatile", "llama-3.1-8b-instant", "mixtral-8x7b-32768", "gemma2-9b-it"]
        },
        "ollama": {
            "enabled": False,
            "api_base": "http://localhost:11434",  # Ollama server URL
            "models": ["llama3.1", "llama3", "mistral", "codellama", "gemma2", "phi3"]
        }
    },
    "active_models": {
        "evaluation": "gpt-4o",
        "ai_lens": "gpt-4o",
        "dataset_generation": "gpt-4o-mini",
        "prompts": "gpt-4o-mini"
    },
    "lightweight_mode": os.getenv("LIGHTWEIGHT_MODE", "true").lower() == "true"
}

class ProviderConfig(BaseModel):
    name: str
    enabled: bool
    api_key: Optional[str] = ""
    # Azure OpenAI specific
    api_base: Optional[str] = ""
    api_version: Optional[str] = ""
    deployment_name: Optional[str] = ""
    # AWS Bedrock specific
    aws_access_key_id: Optional[str] = ""
    aws_secret_access_key: Optional[str] = ""
    aws_region_name: Optional[str] = ""
    # GCP Vertex specific
    vertex_project: Optional[str] = ""
    vertex_location: Optional[str] = ""
    vertex_credentials: Optional[str] = ""

class ActiveModelConfig(BaseModel):
    feature: str  # e.g., "evaluation", "ai_lens"
    model: str    # e.g., "gpt-4"

class FullModelConfig(BaseModel):
    providers: Dict[str, Any]
    active_models: Dict[str, str]
    lightweight_mode: bool

@router.get("/models")
def get_model_config():
    """Get current model configuration with all provider-specific fields"""
    safe_config = {
        "providers": {},
        "active_models": _model_config["active_models"],
        "lightweight_mode": _model_config["lightweight_mode"]
    }
    for name, provider in _model_config["providers"].items():
        provider_info = {
            "enabled": provider["enabled"],
            "models": provider["models"]
        }
        # Add provider-specific fields (without exposing secrets)
        if name == "azure_openai":
            provider_info["has_api_key"] = bool(provider.get("api_key"))
            provider_info["api_base"] = provider.get("api_base", "")
            provider_info["api_version"] = provider.get("api_version", "")
            provider_info["deployment_name"] = provider.get("deployment_name", "")
        elif name == "aws_bedrock":
            provider_info["has_credentials"] = bool(provider.get("aws_access_key_id"))
            provider_info["aws_region_name"] = provider.get("aws_region_name", "")
        elif name == "gcp_vertex":
            provider_info["has_credentials"] = bool(provider.get("vertex_credentials"))
            provider_info["vertex_project"] = provider.get("vertex_project", "")
            provider_info["vertex_location"] = provider.get("vertex_location", "")
        elif name == "ollama":
            provider_info["api_base"] = provider.get("api_base", "")
            provider_info["has_api_key"] = True  # Ollama doesn't need API key
        else:
            provider_info["has_api_key"] = bool(provider.get("api_key"))
        safe_config["providers"][name] = provider_info
    return safe_config

@router.post("/models/provider")
def update_provider(config: ProviderConfig):
    """Enable/disable a provider and set configuration"""
    if config.name not in _model_config["providers"]:
        raise HTTPException(status_code=400, detail=f"Unknown provider: {config.name}")
    
    provider = _model_config["providers"][config.name]
    provider["enabled"] = config.enabled
    
    # Update provider-specific fields and set environment variables
    if config.name == "openai":
        if config.api_key:
            provider["api_key"] = config.api_key
            os.environ["OPENAI_API_KEY"] = config.api_key
    
    elif config.name == "azure_openai":
        if config.api_key:
            provider["api_key"] = config.api_key
            os.environ["AZURE_API_KEY"] = config.api_key
        if config.api_base:
            provider["api_base"] = config.api_base
            os.environ["AZURE_API_BASE"] = config.api_base
        if config.api_version:
            provider["api_version"] = config.api_version
            os.environ["AZURE_API_VERSION"] = config.api_version
        if config.deployment_name:
            provider["deployment_name"] = config.deployment_name
    
    elif config.name == "anthropic":
        if config.api_key:
            provider["api_key"] = config.api_key
            os.environ["ANTHROPIC_API_KEY"] = config.api_key
    
    elif config.name == "aws_bedrock":
        if config.aws_access_key_id:
            provider["aws_access_key_id"] = config.aws_access_key_id
            os.environ["AWS_ACCESS_KEY_ID"] = config.aws_access_key_id
        if config.aws_secret_access_key:
            provider["aws_secret_access_key"] = config.aws_secret_access_key
            os.environ["AWS_SECRET_ACCESS_KEY"] = config.aws_secret_access_key
        if config.aws_region_name:
            provider["aws_region_name"] = config.aws_region_name
            os.environ["AWS_REGION_NAME"] = config.aws_region_name
    
    elif config.name == "gcp_vertex":
        if config.vertex_project:
            provider["vertex_project"] = config.vertex_project
            os.environ["VERTEX_PROJECT"] = config.vertex_project
        if config.vertex_location:
            provider["vertex_location"] = config.vertex_location
            os.environ["VERTEX_LOCATION"] = config.vertex_location
        if config.vertex_credentials:
            provider["vertex_credentials"] = config.vertex_credentials
            os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = config.vertex_credentials
    
    elif config.name == "groq":
        if config.api_key:
            provider["api_key"] = config.api_key
            os.environ["GROQ_API_KEY"] = config.api_key
    
    elif config.name == "ollama":
        if config.api_base:
            provider["api_base"] = config.api_base
    
    return {"status": "updated", "provider": config.name}

@router.post("/models/active")
def set_active_model(config: ActiveModelConfig):
    """Set which model to use for a specific feature"""
    valid_features = ["evaluation", "ai_lens", "dataset_generation", "prompts"]
    if config.feature not in valid_features:
        raise HTTPException(status_code=400, detail=f"Invalid feature. Must be one of: {valid_features}")
    
    _model_config["active_models"][config.feature] = config.model
    return {"status": "updated", "feature": config.feature, "model": config.model}

@router.post("/models/lightweight")
def toggle_lightweight_mode(enabled: bool):
    """Toggle lightweight mode on/off"""
    _model_config["lightweight_mode"] = enabled
    os.environ["LIGHTWEIGHT_MODE"] = str(enabled).lower()
    return {"status": "updated", "lightweight_mode": enabled}

@router.get("/models/active/{feature}")
def get_active_model(feature: str):
    """Get the active model for a specific feature"""
    if feature not in _model_config["active_models"]:
        raise HTTPException(status_code=404, detail=f"Feature not found: {feature}")
    return {"feature": feature, "model": _model_config["active_models"][feature]}
