FROM node:8-slim

#Default values to ovveridden in order to map existing user to another user
ARG UID=1000
ARG GID=1000

RUN DEBIAN_FRONTEND=noninteractive apt-get update &&\
    apt-get -y install libgtkextra-dev libgconf2-dev libnss3 libasound2 libxtst-dev libxss1 &&\
    apt-get clean && rm -rf /var/lib/apt/lists/ &&\
