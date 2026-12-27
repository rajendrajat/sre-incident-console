"""AWS Cloud inventory, Security Group exposure audit, and CloudWatch metrics via boto3."""

from datetime import datetime, timedelta, timezone

import boto3
from botocore.exceptions import BotoCoreError, ClientError

SUPPORTED_REGIONS = ["ap-south-1", "ap-south-2", "us-east-1", "us-west-2", "eu-west-1"]
RISKY_PORTS = {22: "SSH", 3389: "RDP", 5432: "PostgreSQL", 3306: "MySQL", 27017: "MongoDB"}


def _evaluate_sg_risks(security_groups: list[dict]) -> list[dict]:
    """Flag Security Group ingress rules exposing sensitive ports to 0.0.0.0/0 or ::/0."""
    findings = []
    for sg in security_groups:
        sg_id = sg.get("GroupId", "")
        sg_name = sg.get("GroupName", "")
        for perm in sg.get("IpPermissions", []):
            proto = perm.get("IpProtocol", "")
            from_p = perm.get("FromPort")
            to_p = perm.get("ToPort")
            public_v4 = any(r.get("CidrIp") == "0.0.0.0/0" for r in perm.get("IpRanges", []))
            public_v6 = any(r.get("CidrIpv6") == "::/0" for r in perm.get("Ipv6Ranges", []))
            if not (public_v4 or public_v6):
                continue

            if proto == "-1":
                findings.append({
                    "group_id": sg_id,
                    "group_name": sg_name,
                    "port": "ALL",
                    "service": "All Traffic",
                    "cidr": "0.0.0.0/0" if public_v4 else "::/0",
                    "severity": "CRITICAL",
                })
                continue

            if from_p is not None and to_p is not None:
                for port, label in RISKY_PORTS.items():
                    if from_p <= port <= to_p:
                        findings.append({
                            "group_id": sg_id,
                            "group_name": sg_name,
                            "port": str(port),
                            "service": label,
                            "cidr": "0.0.0.0/0" if public_v4 else "::/0",
                            "severity": "HIGH",
                        })
    return findings


def get_aws_overview(region: str = "ap-south-1") -> dict:
    """Retrieve EC2 instances, SSM status, Security Group risks, S3 count, and CloudWatch CPU."""
    if region not in SUPPORTED_REGIONS:
        region = "ap-south-1"

    try:
        ec2 = boto3.client("ec2", region_name=region)
        ssm = boto3.client("ssm", region_name=region)
        s3 = boto3.client("s3", region_name=region)
        cw = boto3.client("cloudwatch", region_name=region)

        reservations = ec2.describe_instances().get("Reservations", [])
        ssm_online_ids = set()
        try:
            for info in ssm.describe_instance_information().get("InstanceInformationList", []):
                if info.get("PingStatus") == "Online":
                    ssm_online_ids.add(info.get("InstanceId"))
        except (BotoCoreError, ClientError):
            pass

        instances = []
        running_id = None
        for res in reservations:
            for inst in res.get("Instances", []):
                tags = {t["Key"]: t["Value"] for t in inst.get("Tags", [])}
                iid = inst.get("InstanceId")
                state = inst.get("State", {}).get("Name", "unknown")
                if state == "running" and running_id is None:
                    running_id = iid
                instances.append({
                    "instance_id": iid,
                    "name": tags.get("Name", "-"),
                    "instance_type": inst.get("InstanceType", "-"),
                    "state": state,
                    "public_ip": inst.get("PublicIpAddress", "-"),
                    "private_ip": inst.get("PrivateIpAddress", "-"),
                    "az": inst.get("Placement", {}).get("AvailabilityZone", "-"),
                    "ssm_online": iid in ssm_online_ids,
                })

        sgs = ec2.describe_security_groups().get("SecurityGroups", [])
        sg_findings = _evaluate_sg_risks(sgs)

        s3_count = 0
        try:
            s3_count = len(s3.list_buckets().get("Buckets", []))
        except (BotoCoreError, ClientError):
            pass

        cpu_points = []
        if running_id:
            end = datetime.now(timezone.utc)
            start = end - timedelta(hours=1)
            metrics = cw.get_metric_statistics(
                Namespace="AWS/EC2",
                MetricName="CPUUtilization",
                Dimensions=[{"Name": "InstanceId", "Value": running_id}],
                StartTime=start,
                EndTime=end,
                Period=300,
                Statistics=["Average"],
            )
            for dp in sorted(metrics.get("Datapoints", []), key=lambda d: d["Timestamp"]):
                cpu_points.append({
                    "timestamp": dp["Timestamp"].strftime("%H:%M"),
                    "cpu_avg": round(dp["Average"], 2),
                })

        return {
            "aws_connected": True,
            "region": region,
            "supported_regions": SUPPORTED_REGIONS,
            "ec2_instances": instances,
            "security_group_count": len(sgs),
            "security_risks": sg_findings,
            "s3_bucket_count": s3_count,
            "cloudwatch_instance_id": running_id,
            "cloudwatch_cpu": cpu_points,
            "error": None,
        }
    except (BotoCoreError, ClientError) as exc:
        return {
            "aws_connected": False,
            "region": region,
            "supported_regions": SUPPORTED_REGIONS,
            "ec2_instances": [],
            "security_group_count": 0,
            "security_risks": [],
            "s3_bucket_count": 0,
            "cloudwatch_instance_id": None,
            "cloudwatch_cpu": [],
            "error": str(exc),
        }
