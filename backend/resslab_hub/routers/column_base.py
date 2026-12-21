"""
Handle /column-bases requests (exposed column base connections, #232)
"""

from typing import List, Optional

from fastapi import APIRouter, Depends, Path, Query
from fastapi.responses import StreamingResponse
from fastapi_pagination.default import Page
from sqlalchemy.ext.asyncio import AsyncSession

from resslab_hub.models.api import (
    ColumnBaseField,
    ColumnBaseModel,
    ColumnBaseNumberField,
    CountModel,
    FieldsModel,
    MatrixModel,
    RangeModel,
)
from resslab_hub.models.database.column_base import (
    ColumnBase,
    ColumnBaseForceDrift,
    ColumnBaseMomentRotation,
)
from resslab_hub.utils.common import Component
from resslab_hub.utils.database import get_session
from resslab_hub.utils.pagination import ExtendedPage

router = APIRouter(
    prefix="/column-bases",
    tags=["column-bases"],
)

component = Component(
    "column-bases",
    database_type=ColumnBase,
    model_type=ColumnBaseModel,
    id_column=ColumnBase.id,
    ignored_columns={
        ColumnBase.not_reported,
        ColumnBase.moment_rotation_count,
        ColumnBase.force_drift_count,
    },  # type: ignore
)

moment_rotation_component = component.get_sub(
    "moment-rotation",
    ColumnBaseMomentRotation.column_base_id,
    ColumnBaseMomentRotation.id,
    {
        ColumnBaseMomentRotation.base_rotation: "Base Rotation [rad]",
        ColumnBaseMomentRotation.base_moment: "Base Moment [kN-m]",
    },
)
force_drift_component = component.get_sub(
    "force-drift",
    ColumnBaseForceDrift.column_base_id,
    ColumnBaseForceDrift.id,
    {
        ColumnBaseForceDrift.drift_ratio: "Column Drift Ratio [%]",
        ColumnBaseForceDrift.lateral_force: "Lateral Force [kN]",
    },
)


@router.get("", response_model=ExtendedPage[ColumnBaseModel])
async def get_column_bases(
    session: AsyncSession = Depends(get_session),
    query: Optional[str] = Query(None),
    sort_by: List[str] = Query([]),
    sort_desc: List[bool] = Query([]),
) -> Page[ColumnBaseModel]:
    """
    Get paginated column base connections
    """
    return await component.get_page(session, query, sort_by, sort_desc)


@router.get("/fields", response_model=List[FieldsModel])
async def get_column_bases_fields(
    session: AsyncSession = Depends(get_session),
    fields: List[ColumnBaseField] = Query([]),
) -> List[FieldsModel]:
    """
    Get filtered fields
    """
    return await component.get_fields(session, [field.value for field in fields])


@router.get("/counts", response_model=List[CountModel])
async def get_column_bases_counts(
    session: AsyncSession = Depends(get_session),
    fields: List[ColumnBaseField] = Query([]),
    query: Optional[str] = Query(None),
) -> List[CountModel]:
    """
    Get occurences count of field values
    """
    return await component.get_counts(session, [field.value for field in fields], query)


@router.get("/range", response_model=RangeModel)
async def get_column_bases_range(
    session: AsyncSession = Depends(get_session),
    field: ColumnBaseNumberField = Query(...),
) -> RangeModel:
    """
    Get range of field
    """
    return await component.get_range(session, field.value)


@router.get("/matrix", response_model=MatrixModel)
async def get_column_bases_matrix(
    session: AsyncSession = Depends(get_session),
    fields: List[ColumnBaseField] = Query(...),
    query: Optional[str] = Query(None),
) -> MatrixModel:
    return await component.get_matrix(session, [field.value for field in fields], query)


@router.get("/csv", response_class=StreamingResponse)
async def get_column_bases_csv(
    session: AsyncSession = Depends(get_session),
    ids: List[str] = Query([]),
) -> StreamingResponse:
    """
    Get master csv
    """
    return await component.get_csv(session, ids)


@router.get("/distinct", response_model=int)
async def get_column_bases_distinct(
    session: AsyncSession = Depends(get_session),
    fields: List[ColumnBaseField] = Query([]),
) -> int:
    """
    Get distinct count
    """
    return await component.get_distinct(session, [field.value for field in fields])


@router.get("/{column_base_id}/moment-rotation", response_model=List[List[float]])
async def get_column_bases_moment_rotation(
    session: AsyncSession = Depends(get_session),
    column_base_id: str = Path(...),
    size: int = Query(1024, ge=0),
) -> List[List[float]]:
    """
    Get the base moment versus base rotation series of a test
    """
    return await moment_rotation_component.get_series(session, column_base_id, size)


@router.get("/{column_base_id}/moment-rotation/csv", response_class=StreamingResponse)
async def get_column_bases_moment_rotation_csv(
    session: AsyncSession = Depends(get_session),
    column_base_id: str = Path(...),
) -> StreamingResponse:
    """
    Get the base moment versus base rotation csv of a test
    """
    return await moment_rotation_component.get_csv(session, column_base_id)


@router.get("/{column_base_id}/force-drift", response_model=List[List[float]])
async def get_column_bases_force_drift(
    session: AsyncSession = Depends(get_session),
    column_base_id: str = Path(...),
    size: int = Query(1024, ge=0),
) -> List[List[float]]:
    """
    Get the lateral force versus column drift ratio series of a test
    """
    return await force_drift_component.get_series(session, column_base_id, size)


@router.get("/{column_base_id}/force-drift/csv", response_class=StreamingResponse)
async def get_column_bases_force_drift_csv(
    session: AsyncSession = Depends(get_session),
    column_base_id: str = Path(...),
) -> StreamingResponse:
    """
    Get the lateral force versus column drift ratio csv of a test
    """
    return await force_drift_component.get_csv(session, column_base_id)
