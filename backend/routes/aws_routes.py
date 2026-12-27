"""API routes for AWS inventory, Security Group audit, and CloudWatch metrics."""

from fastapi import APIRouter, Depends, Query

from auth import get_current_user
from services.aws_service import get_aws_overview

router = APIRouter(prefix="/api/aws", tags=["aws"])


@router.get("/overview")
def aws_overview(
    region: str = Query(default="ap-south-1"),
    current_user: dict = Depends(get_current_user),
):
    """Return AWS EC2, SSM, Security Group risk findings, S3 count, and CloudWatch CPU."""
    return get_aws_overview(region)
