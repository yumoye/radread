# RadRead

A free website for practicing radiology reading and report writing, in English and Chinese: **<https://radread.biomedcloud.org/>**

Read a case, write your report, judge the AI prompts, then check your answer. There are 191 cases (78 X-ray, 58 CT, 55 MRI). Everything runs in the browser, and answers stay on your device.

> Not for diagnosis. The website and its images are for non-commercial teaching only.

## Run it locally

Needs Python 3.8 or later.

```sh
pip install pillow
python3 fetch_data.py                                # downloads about 0.5 GB
python3 reading-trainer-site/build_site.py dist
python3 -m http.server -d dist 8000
```

Open <http://localhost:8000/>.

## Deploy

Upload `dist/` to any static host. For AWS, `reading-trainer-site/aws.yaml` is a CloudFormation template (S3 and CloudFront, us-east-1). Set `MainDomain`, `Domain` and `ZoneId` to your own.

## Files

- `reading-trainer/`: training pages, cases and report checker
- `reading-trainer-site/`: home page, menu, site build and AWS template
- `fetch_data.py`, `data.sha256`: data download and checksums

## License

The code is under the [MIT License](LICENSE). It does not cover the dataset material: images, reports and annotations keep the licenses of their original datasets.

The images and the chest X-ray case text are not in this repository. They come from public datasets, and `fetch_data.py` downloads them from the website.

Some do not allow commercial use: Open-i chest X-rays (CC BY-NC-ND 4.0), CQ500 head CT (CC BY-NC-SA 4.0), KneeMRI (CC BY-NC-ND 4.0), PI-CAI prostate MRI (CC BY-NC 4.0) and RibFrac (CC BY-NC 4.0). CQ500 also has its own end user agreement.

Authors, links and changes for every dataset are listed under [Evidence](https://radread.biomedcloud.org/xray/#basis) on each training page.
